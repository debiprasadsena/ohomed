import { speechClip } from "./speech.js";
import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

try {
  process.loadEnvFile?.("../../.env");
} catch {
  // .env is optional in CI/production where env vars are injected directly
}
import {
  readGtin, missingSubject,
  AttachPrescriptionRequestSchema,
  CreateScanRequestSchema,
  LocaleCodeSchema,
  PlaybackRequestSchema,
  ReviewDecisionRequestSchema,
  SubmitAnswerRequestSchema,
  VoiceAnswerRequestSchema,
  type ErrorResponse,
  type PlaybackRequest,
} from "@ohomed/contracts";
import { prescriptionSections, hasPrescriptionEvidence, possiblePrescription, splitEvidence, recoverBrand, unrelatedPack, REAL_BRANDS, FICTIONAL_SAMPLES, evaluatePlayback, evaluateScan } from "@ohomed/domain";
import { getLocalizedUiStrings, localizeScanResponse, warmAllLocales } from "./i18n/translator.js";
import { parseAndValidateImageDataUrl } from "./media/validate.js";
import { getSarvamStatus, sarvamClient } from "./sarvam/client.js";
import { createSession, getSession, revokeSession, signSessionToken, verifySessionToken, type StoredScanSession } from "./store.js";

// Only trust catalogue IDs from the operator's reviewed GTIN mapping.
const barcodeIndex = new Map<string,string>();
for (const [raw,id] of Object.entries(JSON.parse(process.env.OHOMED_GTIN_MAP ?? "{}"))) {
  const code = readGtin(raw);
  if (!code || typeof id !== "string" || REAL_BRANDS[id]?.labelStatus !== "current" ||
      barcodeIndex.has(code)) throw new Error("Invalid or duplicate GTIN mapping");
  barcodeIndex.set(code,id);
}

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

const outcomes = new Map<string, number>();

async function withSessionToken(session: StoredScanSession) {
  const scan = evaluateScan(session);
  if (session.packViews) {
    const outcome = scan.uncertainty?.reasonCode ?? scan.question?.id ?? scan.status;
    outcomes.set(outcome, (outcomes.get(outcome) ?? 0) + 1);
    // Aggregate counters only. No image, OCR, user, scan ID or medicine name.
    if (process.env.SCAN_METRICS === "1") console.info("pack outcomes", Object.fromEntries(outcomes));
  }
  if (scan.product && !scan.documentText && scan.personalPrescription?.verificationState !== "simulated_verified") {
    const request: PlaybackRequest = {
      scanId: scan.scanId, locale: session.locale, speed: "normal",
      section: scan.status === "identified" ? (session.packViews ? "identity" : "product") : "help",
    };
    const playback = evaluatePlayback(scan, request);
    if (playback.allowed && playback.textToSpeak) {
      speechClip(playback.textToSpeak, request, true, session.packViews ? scan : undefined);
    }
  }
  const localized = await localizeScanResponse(scan, session.locale);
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

      const {previous, imageDataUrl, source} = parsed.data;
      const isPack = parsed.data.scanMode !== "prescription" && source !== "sample";
      if ((source !== "sample" && !imageDataUrl) || (source === "sample" && imageDataUrl)) {
        sendError(res, 400, "INVALID_INPUT", "Please provide a real photo or choose a sample.");
        return;
      }
      const token = getHeaderToken(req);
      const signed = previous && verifySessionToken(token);
      const prior = signed && signed.scanId === previous?.scanId && signed.revision === previous.revision
        ? getSession(signed.scanId, token) : undefined;
      if (previous && (!isPack || !prior?.packViews || previous.revision !== prior.revision ||
          prior.packViews.length >= 3 || Date.now() - prior.createdAt > 300000 ||
          evaluateScan(prior).status !== "needs_clarification")) {
        sendError(res, 409, "STALE_REVISION", "Start a new scan for this pack.");
        return;
      }
      let extractedPack = undefined;
      let documentSections = undefined;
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
        if (!getSarvamStatus().liveEnabled) {
          sendError(res, 503, "INVALID_INPUT", "Image reading is unavailable. Try a demo sample.");
          return;
        }
        const doc = await sarvamClient.parseDocument({
          imageBase64: validated.base64,
          mimeType: validated.mimeType,
          locale: parsed.data.locale,
          mode: parsed.data.scanMode === "prescription" ? "mixed" : "printed",
          scanMode: parsed.data.scanMode,
        });
        const rawFields = doc.extracted ?? {evidenceLineIds:[],rawText:doc.lines.map(l => l.text).join("\n")};
        const evidence = splitEvidence([isPack ? rawFields.rawText ?? "" : rawFields.prescriptionSummary ?? ""]);
        const text = evidence.lines.join(isPack ? " " : "\n").trim();
        const fields = isPack ? recoverBrand({...rawFields, rawText:text}) : rawFields;
        const unclear = !!fields.unclearSubject || evidence.ambiguous;
        // Never sign or append a rejected view to a valid scan.
        const detectedSubject = unclear ? undefined : doc.detectedSubject ?? (isPack
          ? (fields.isPrescription ? "prescription" as const : undefined)
          : (!fields.isPrescription && Boolean(fields.brandName || fields.ingredients?.length || fields.strength || fields.formulation)
              ? "pack" as const : undefined));
        if (detectedSubject || unclear || (isPack ? unrelatedPack(fields) : !fields.isPrescription || !hasPrescriptionEvidence(text))) {
          sendJson(res,200,missingSubject(isPack ? "pack" : "prescription",parsed.data.locale,randomUUID(),1,
            unclear || (!isPack && possiblePrescription(text)), detectedSubject));
          return;
        }
        if (isPack) {
          const code = readGtin(parsed.data.gtin ?? "");
          extractedPack = {...fields, rawText:text, barcodeProductId:code ? barcodeIndex.get(code) : undefined};
        } else {
          documentSections = prescriptionSections(text);
          if (!documentSections.length) {
            sendJson(res,200,missingSubject("prescription",parsed.data.locale,randomUUID(),1,true));
            return;
          }
        }
      }

      if (prior && previous && extractedPack) {
        if (prior.revoked || prior.revision !== previous.revision) {
          sendError(res, 409, "STALE_REVISION", "This scan has changed.");
          return;
        }
        prior.packViews!.push(extractedPack);
        prior.revision++;
        prior.locale = parsed.data.locale;
        sendJson(res, 200, await withSessionToken(prior));
        return;
      }
      const scanId = randomUUID();
      const sampleId = extractedPack || documentSections ? undefined : (parsed.data.sampleId ?? "sample_clear_otc");
      const session = {
        scanId,
        scanMode: parsed.data.scanMode,
        sampleId,
        documentSections,
        packViews: isPack && extractedPack ? [extractedPack] : undefined,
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

      if (session.packViews) {
        // A user may stop collecting evidence, never supply an identity.
        const question = evaluateScan(session).question;
        if (!question?.allowCantTell || parsed.data.questionId !== question.id ||
            !parsed.data.cantTell || parsed.data.answerValue !== "finish-strip") {
          sendError(res, 400, "INVALID_INPUT", "Pack identification requires printed evidence.");
          return;
        }
        session.finishedPack = true;
        session.revision++;
        sendJson(res, 200, await withSessionToken(session));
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
      const documentQuestion = parsed.data.questionId === "ask-document";
      const followUp = parsed.data.questionId === "ask-product";
      const current = evaluateScan(session);
      if (documentQuestion && (!current.documentText || !getSarvamStatus().liveEnabled)) {
        sendError(res,400,"INVALID_INPUT","Scan a prescription first.");
        return;
      }
      if (followUp && (!session.packViews || !current.product || !getSarvamStatus().liveEnabled)) {
        sendError(res, 400, "INVALID_INPUT", "Scan a labelled product first.");
        return;
      }
      const transcription = await sarvamClient.transcribeSpeech({
        keyterms: followUp && current.product ? [
          current.product.brandName, ...current.product.genericIngredients.map(i => i.name),
        ] : undefined,
        audioBase64: parsed.data.audioBase64,
        locale: parsed.data.locale,
      });
      if (followUp || documentQuestion) {
        const intent = transcription.needsConfirmation ? "clarify" :
          await sarvamClient.classifyQuestion(transcription.transcript, documentQuestion, parsed.data.previousTopic);
        if (documentQuestion && intent === "read") {
          // Voice recognition never grants permission to speak private text.
          sendJson(res,200,{...transcription,showDocument:true});
          return;
        }
        const topic = intent === "read" ? "clarify" : intent;
        const request: PlaybackRequest = { scanId:session.scanId, speed:"normal", section:topic,
          locale:parsed.data.locale };
        const playback = evaluatePlayback(current, request);
        if (!playback.allowed || !playback.textToSpeak) {
          sendError(res,403,"PLAYBACK_BLOCKED","Cannot answer this question.");
          return;
        }
        const clip = speechClip(playback.textToSpeak, request, true,
          session.packViews && ["uses","precautions","side_effects"].includes(topic) ? current : undefined);
        await clip.translated;
        sendJson(res,200,{...transcription,topic,answer:clip.narration});
        return;
      }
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
        session.documentSections = undefined;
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
        const doc = await sarvamClient.parseDocument({
          imageBase64:validated.base64, mimeType:validated.mimeType, locale:session.locale,
          mode:"mixed", scanMode:"prescription",
        });
        const text = doc.extracted?.prescriptionSummary ?? "";
        const detectedSubject = doc.detectedSubject ?? (!doc.extracted?.isPrescription && Boolean(
          doc.extracted?.brandName || doc.extracted?.ingredients?.length || doc.extracted?.strength || doc.extracted?.formulation
        ) ? "pack" as const : undefined);
        if (detectedSubject || !doc.extracted?.isPrescription || !hasPrescriptionEvidence(text)) {
          sendJson(res,200,missingSubject("prescription",session.locale,randomUUID(),1,
            !!doc.extracted?.unclearSubject || possiblePrescription(text), detectedSubject));
          return;
        }
        const sections = prescriptionSections(text);
        if (!sections.length) {
          sendJson(res,200,missingSubject("prescription",session.locale,randomUUID(),1,true));
          return;
        }
        session.hasPrescription = true;
        session.documentSections = sections;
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
      if (parsed.data.scanId !== session.scanId ||
          (parsed.data.revision !== undefined && parsed.data.revision !== session.revision)) {
        sendError(res, 409, "STALE_REVISION", "This result has changed.");
        return;
      }
      const current = evaluateScan(session);
      const playback = evaluatePlayback(current, parsed.data);
      if (playback.allowed && playback.textToSpeak) {
        // These answers are fixed help messages. Document text itself stays private.
        const fixedHelp = current.documentText && ["refer","clarify","precautions"].includes(parsed.data.section);
        const reusable = Boolean(fixedHelp || current.product && !current.documentText &&
          ["identity","ingredients","product","uses","precautions","side_effects","refer","clarify"].includes(parsed.data.section) &&
          current.personalPrescription?.verificationState !== "simulated_verified");
        const packDetails = reusable && session.packViews &&
          ["identity","ingredients","product","uses","precautions","side_effects"].includes(parsed.data.section);
        const labelHelp = parsed.data.section === "help" &&
          (current.uncertainty?.labelName || current.uncertainty?.stripIssue || current.question?.id.startsWith("pack-"));
        const clip = speechClip(playback.textToSpeak, parsed.data, reusable,
          packDetails || labelHelp ? current : undefined);
        if (parsed.data.stream) {
          await clip.send(res);
          return;
        }
        while (!clip.done) await clip.changed;
        const textToSpeak = clip.narration ?? playback.textToSpeak;
        sendJson(res, 200, { ...playback, textToSpeak,
          audioBase64: clip.failed ? undefined : Buffer.concat(clip.chunks).toString("base64"),
          provider: clip.failed ? "unavailable" : "sarvam_bulbul" });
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
    if (res.headersSent || res.destroyed) { res.destroy(); return; }
    console.error("[OhoMed API error]", err instanceof Error ? err.name : "Unknown");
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
