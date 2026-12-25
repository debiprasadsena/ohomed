import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import {
  AttachPrescriptionRequestSchema,
  CreateScanRequestSchema,
  PlaybackRequestSchema,
  ReviewDecisionRequestSchema,
  SubmitAnswerRequestSchema,
  type ErrorResponse,
} from "@ohomed/contracts";
import { FICTIONAL_SAMPLES, evaluatePlayback, evaluateScan } from "@ohomed/domain";
import { getSarvamStatus, sarvamClient } from "./sarvam/client.js";
import { createSession, getSession, revokeSession } from "./store.js";

const PORT = Number(process.env.PORT ?? 4000);
const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS ?? "http://localhost:8081,http://localhost:3000")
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
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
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

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf-8");
  return raw ? JSON.parse(raw) : {};
}

export const server = createServer(async (req, res) => {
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

    if (req.method === "POST" && pathname === "/api/scans") {
      const body = await readJsonBody(req);
      const parsed = CreateScanRequestSchema.safeParse(body);
      if (!parsed.success) {
        sendError(res, 400, "INVALID_INPUT", "Invalid scan request or missing consent.");
        return;
      }

      const scanId = randomUUID();
      const sampleId = parsed.data.sampleId ?? "sample_clear_otc";
      const session = {
        scanId,
        sampleId,
        revision: 1,
        answers: [],
        hasPrescription: parsed.data.hasPrescription,
        prescriptionSampleId: parsed.data.prescriptionSampleId,
        createdAt: Date.now(),
        revoked: false,
      };
      createSession(session);
      sendJson(res, 201, evaluateScan(session));
      return;
    }

    const scanMatch = pathname.match(/^\/api\/scans\/([^/]+)$/);
    if (req.method === "GET" && scanMatch) {
      const session = getSession(scanMatch[1]!);
      if (!session) {
        sendError(res, 404, "SESSION_NOT_FOUND", "Scan session not found or expired.");
        return;
      }
      sendJson(res, 200, evaluateScan(session));
      return;
    }

    const answerMatch = pathname.match(/^\/api\/scans\/([^/]+)\/answers$/);
    if (req.method === "POST" && answerMatch) {
      const session = getSession(answerMatch[1]!);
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

      session.answers.push({
        questionId: parsed.data.questionId,
        answerValue: parsed.data.answerValue,
        cantTell: parsed.data.cantTell,
      });
      session.revision += 1;
      sendJson(res, 200, evaluateScan(session));
      return;
    }

    const rxMatch = pathname.match(/^\/api\/scans\/([^/]+)\/prescription$/);
    if (req.method === "POST" && rxMatch) {
      const session = getSession(rxMatch[1]!);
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
      } else {
        session.hasPrescription = true;
        session.prescriptionSampleId =
          parsed.data.prescriptionSampleId ?? "rx-glucofict-verified";
      }
      session.revision += 1;
      sendJson(res, 200, evaluateScan(session));
      return;
    }

    const playbackMatch = pathname.match(/^\/api\/results\/([^/]+)\/playback$/);
    if (req.method === "POST" && playbackMatch) {
      const session = getSession(playbackMatch[1]!);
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
        const tts = await sarvamClient.synthesizeSpeech({
          text: playback.textToSpeak,
          locale: playback.locale,
          speed: parsed.data.speed,
        });
        sendJson(res, 200, { ...playback, ...tts });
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
  } catch {
    sendError(res, 500, "INVALID_INPUT", "Unexpected server error.");
  }
});

if (process.env.NODE_ENV !== "test") {
  server.listen(PORT, () => {
    console.log(`OhoMed API listening on http://localhost:${PORT}`);
  });
}
