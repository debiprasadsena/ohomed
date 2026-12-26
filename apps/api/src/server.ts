import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

try {
  process.loadEnvFile?.("../../.env");
} catch {
  // .env is optional in CI/production where env vars are injected directly
}
import {
  AttachPrescriptionRequestSchema,
  CreateScanRequestSchema,
  LocaleCodeSchema,
  PlaybackRequestSchema,
  ReviewDecisionRequestSchema,
  SubmitAnswerRequestSchema,
  VoiceAnswerRequestSchema,
  type ErrorResponse,
} from "@ohomed/contracts";
import { FICTIONAL_SAMPLES, evaluatePlayback, evaluateScan } from "@ohomed/domain";
import { getLocalizedUiStrings, localizeScanResponse, warmAllLocales } from "./i18n/translator.js";
import { parseAndValidateImageDataUrl } from "./media/validate.js";
import { getSarvamStatus, sarvamClient } from "./sarvam/client.js";
import { createSession, getSession, revokeSession, signSessionToken, type StoredScanSession } from "./store.js";

const PORT = Number(process.env.PORT ?? 4000);
const scanRateWindow = new Map<string, number[]>();

function isScanRateLimited(req: IncomingMessage): boolean {
  if (process.env.NODE_ENV === "test") return false;
  const ip =
    (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ||
    req.socket.remoteAddress ||
    "local";
  const now = Date.now();
  const recent = (scanRateWindow.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 10) {
    scanRateWindow.set(ip, recent);
    return true;
  }
  recent.push(now);
  scanRateWindow.set(ip, recent);
  return false;
}
const ALLOWED_ORIGINS = new Set(
  (
    process.env.ALLOWED_ORIGINS ??
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8081,http://localhost:3000"
  )
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean)
);

function setSecurityHeaders(req: IncomingMessage, res: ServerResponse): void {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization,X-OhoMed-Session");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function sendError(
  res: ServerResponse,
  status: number,
  code: ErrorResponse["code"],
  message: string
): void {
  sendJson(res, status, { code, message } satisfies ErrorResponse);
}

function getHeaderToken(req: IncomingMessage): string | undefined {
  const val = req.headers["x-ohomed-session"];
  return typeof val === "string" ? val : undefined;
}

async function withSessionToken(session: StoredScanSession) {
  const localized = await localizeScanResponse(evaluateScan(session), session.locale);
  return { ...localized, sessionToken: signSessionToken(session) };
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf-8");
  return raw ? JSON.parse(raw) : {};
}

export async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  setSecurityHeaders(req, res);

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  const pathname = url.pathname;

  try {
    if (req.method === "GET" && pathname === "/health") {
      sendJson(res, 200, {
        ok: true,
        mode: "prototype_fictional_samples",
        sarvam: getSarvamStatus(),
      });
      return;
    }

    if (req.method === "GET" && pathname === "/api/samples") {
      sendJson(res, 200, { samples: Object.values(FICTIONAL_SAMPLES) });
      return;
    }

    const i18nMatch = pathname.match(/^\/api\/i18n\/([^/]+)$/);
    if (req.method === "GET" && i18nMatch) {
      const parsedLocale = LocaleCodeSchema.safeParse(i18nMatch[1]);
      if (!parsedLocale.success) {
        sendError(res, 400, "INVALID_INPUT", "Unsupported locale.");
        return;
      }
      const strings = await getLocalizedUiStrings(parsedLocale.data);
      sendJson(res, 200, { locale: parsedLocale.data, strings });
      return;
    }

    if (req.method === "POST" && pathname === "/api/scans") {
      if (isScanRateLimited(req)) {
        sendError(res, 429, "RATE_LIMITED", "Too many scans (limit 10 per minute). Please wait and retry.");
        return;
      }
      const body = await readJsonBody(req);
      const parsed = CreateScanRequestSchema.safeParse(body);
      if (!parsed.success) {
        sendError(res, 400, "INVALID_INPUT", "Invalid scan request or missing consent.");
        return;
      }

      let extractedPack = undefined;
      if (parsed.data.imageDataUrl) {
        const validated = parseAndValidateImageDataUrl(parsed.data.imageDataUrl);
        if (!validated) {
          sendError(
            res,
            400,
            "INVALID_INPUT",
            "Unsupported image format or size. Use JPEG, PNG, or WebP under 3 MB."
          );
          return;
        }
        const doc = await sarvamClient.parseDocument({
          imageBase64: validated.base64,
          mimeType: validated.mimeType,
          locale: parsed.data.locale,
          mode: parsed.data.scanMode === "prescription" ? "mixed" : "printed",
          scanMode: parsed.data.scanMode,
        });
        if (doc.extracted) {
          extractedPack = doc.extracted;
        } else {
          const extracted = await sarvamClient.extractPackFields({ lines: doc.lines });
          extractedPack = extracted.fields;
        }
      }

      const scanId = randomUUID();
      const sampleId = extractedPack ? undefined : (parsed.data.sampleId ?? "sample_clear_otc");
      const session = {
        scanId,
        scanMode: parsed.data.scanMode,
        sampleId,
        extractedPack,
        locale: parsed.data.locale,
        revision: 1,
        answers: [],
        hasPrescription: parsed.data.hasPrescription,
        prescriptionSampleId: parsed.data.prescriptionSampleId,
        createdAt: Date.now(),
        revoked: false,
      };
      createSession(session);
      sendJson(res, 201, await withSessionToken(session));
      return;
    }

    const scanMatch = pathname.match(/^\/api\/scans\/([^/]+)$/);
    if (req.method === "GET" && scanMatch) {
      const session = getSession(scanMatch[1]!, getHeaderToken(req));
      if (!session) {
        sendError(res, 404, "SESSION_NOT_FOUND", "Scan session not found or expired.");
        return;
      }
      const reqLocale = LocaleCodeSchema.safeParse(url.searchParams.get("locale"));
      const targetLocale = reqLocale.success ? reqLocale.data : session.locale;
      const localized = await localizeScanResponse(evaluateScan(session), targetLocale);
      sendJson(res, 200, { ...localized, sessionToken: signSessionToken(session) });
      return;
    }

    const answerMatch = pathname.match(/^\/api\/scans\/([^/]+)\/answers$/);
    if (req.method === "POST" && answerMatch) {
      const session = getSession(answerMatch[1]!, getHeaderToken(req));
      if (!session) {
        sendError(res, 404, "SESSION_NOT_FOUND", "Scan session not found or expired.");
        return;
      }
      const body = await readJsonBody(req);
      const parsed = SubmitAnswerRequestSchema.safeParse(body);
      if (!parsed.success) {
        sendError(res, 400, "INVALID_INPUT", "Invalid answer payload.");
        return;
      }
      if (parsed.data.revision !== session.revision) {
        sendError(res, 409, "STALE_REVISION", "Stale scan revision; please refresh.");
        return;
      }

      let normalizedAnswer = parsed.data.answerValue;
      if (
        !parsed.data.cantTell &&
        session.locale !== "en" &&
        /[^\x00-\x7F]/.test(normalizedAnswer)
      ) {
        const translated = await sarvamClient.translateText({
          text: normalizedAnswer,
          sourceLocale: session.locale,
          targetLocale: "en",
        });
        if (translated.translatedText.trim()) {
          normalizedAnswer = `${normalizedAnswer} ${translated.translatedText}`;
        }
      }

      session.answers.push({
        questionId: parsed.data.questionId,
        answerValue: normalizedAnswer,
        cantTell: parsed.data.cantTell,
      });
      session.revision += 1;
      sendJson(res, 200, await withSessionToken(session));
      return;
    }

    const voiceMatch = pathname.match(/^\/api\/scans\/([^/]+)\/voice-answer$/);
    if (req.method === "POST" && voiceMatch) {
      const session = getSession(voiceMatch[1]!, getHeaderToken(req));
      if (!session) {
        sendError(res, 404, "SESSION_NOT_FOUND", "Scan session not found or expired.");
        return;
      }
      const body = await readJsonBody(req);
      const parsed = VoiceAnswerRequestSchema.safeParse(body);
      if (!parsed.success) {
        sendError(res, 400, "INVALID_INPUT", "Invalid voice answer payload.");
        return;
      }
      if (parsed.data.revision !== session.revision) {
        sendError(res, 409, "STALE_REVISION", "Stale scan revision; please refresh.");
        return;
      }
      const transcription = await sarvamClient.transcribeSpeech({
        audioBase64: parsed.data.audioBase64,
        locale: parsed.data.locale,
      });
      sendJson(res, 200, transcription);
      return;
    }

    const rxMatch = pathname.match(/^\/api\/scans\/([^/]+)\/prescription$/);
    if (req.method === "POST" && rxMatch) {
      const session = getSession(rxMatch[1]!, getHeaderToken(req));
      if (!session) {
        sendError(res, 404, "SESSION_NOT_FOUND", "Scan session not found or expired.");
        return;
      }
      const body = await readJsonBody(req);
      const parsed = AttachPrescriptionRequestSchema.safeParse(body);
      if (!parsed.success) {
        sendError(res, 400, "INVALID_INPUT", "Invalid prescription payload.");
        return;
      }
      if (parsed.data.revision !== session.revision) {
        sendError(res, 409, "STALE_REVISION", "Stale scan revision; please refresh.");
        return;
      }

      if (parsed.data.declined) {
        session.hasPrescription = false;
        session.prescriptionSampleId = undefined;
        session.extractedPrescriptionText = undefined;
      } else if (parsed.data.prescriptionDataUrl) {
        const validated = parseAndValidateImageDataUrl(parsed.data.prescriptionDataUrl);
        if (!validated) {
          sendError(
            res,
            400,
            "INVALID_INPUT",
            "Unsupported prescription image format or size. Use JPEG, PNG, or WebP under 3 MB."
          );
          return;
        }
        session.hasPrescription = true;
        session.extractedPrescriptionText = await sarvamClient.parsePrescriptionImage({
          imageBase64: validated.base64,
          mimeType: validated.mimeType,
        });
      } else {
        session.hasPrescription = true;
        session.prescriptionSampleId =
          parsed.data.prescriptionSampleId ?? "rx-glucofict-verified";
      }
      session.revision += 1;
      sendJson(res, 200, await withSessionToken(session));
      return;
    }

    if (req.method === "POST" && pathname === "/api/tts") {
      const body = (await readJsonBody(req)) as { text?: unknown; locale?: unknown };
      const text = typeof body?.text === "string" ? body.text.trim() : "";
      const locParsed = LocaleCodeSchema.safeParse(body?.locale);
      if (!text || text.length > 300 || !locParsed.success) {
        sendError(res, 400, "INVALID_INPUT", "Invalid TTS request.");
        return;
      }
      const tts = await sarvamClient.synthesizeSpeech({
        text,
        locale: locParsed.data,
        speed: "normal",
      });
      sendJson(res, 200, tts);
      return;
    }

    const playbackMatch = pathname.match(/^\/api\/results\/([^/]+)\/playback$/);
    if (req.method === "POST" && playbackMatch) {
      const session = getSession(playbackMatch[1]!, getHeaderToken(req));
      if (!session) {
        sendError(res, 404, "SESSION_NOT_FOUND", "Scan session not found or expired.");
        return;
      }
      const body = await readJsonBody(req);
      const parsed = PlaybackRequestSchema.safeParse(body);
      if (!parsed.success) {
        sendError(res, 400, "INVALID_INPUT", "Invalid playback request.");
        return;
      }
      const current = evaluateScan(session);
      const playback = evaluatePlayback(current, parsed.data);
      if (playback.allowed && playback.textToSpeak) {
        const translated = await sarvamClient.translateText({
          text: playback.textToSpeak,
          sourceLocale: "en",
          targetLocale: playback.locale,
        });
        const localizedText = translated.translatedText;
        const tts = await sarvamClient.synthesizeSpeech({
          text: localizedText,
          locale: playback.locale,
          speed: parsed.data.speed,
        });
        sendJson(res, 200, { ...playback, textToSpeak: localizedText, ...tts });
        return;
      }
      sendJson(res, playback.allowed ? 200 : 403, playback);
      return;
    }

    const reviewMatch = pathname.match(/^\/api\/items\/([^/]+)\/reviews$/);
    if (req.method === "POST" && reviewMatch) {
      const body = await readJsonBody(req);
      const parsed = ReviewDecisionRequestSchema.safeParse(body);
      if (!parsed.success) {
        sendError(res, 400, "INVALID_INPUT", "Invalid review payload.");
        return;
      }
      sendJson(res, 200, {
        itemId: reviewMatch[1],
        decision: parsed.data.decision,
        simulated: true,
        note: parsed.data.note ?? "Simulated professional review recorded for prototype demo.",
      });
      return;
    }

    const deleteSessionMatch = pathname.match(/^\/api\/sessions\/([^/]+)$/);
    if (req.method === "DELETE" && deleteSessionMatch) {
      revokeSession(deleteSessionMatch[1]!);
      sendJson(res, 200, { revoked: true });
      return;
    }

    sendError(res, 404, "INVALID_INPUT", "Route not found.");
  } catch (err) {
    console.error("[OhoMed API error]", err);
    sendError(res, 500, "INVALID_INPUT", "Unexpected server error.");
  }
}

export const server = createServer((req, res) => {
  void handleRequest(req, res);
});

if (process.env.NODE_ENV !== "test" && !process.env.VERCEL) {
  server.listen(PORT, () => {
    console.log(`OhoMed API listening on http://localhost:${PORT}`);
    void warmAllLocales();
  });
}
