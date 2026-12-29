import { speechClip, turnSpeech } from "./speech.js";
import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

try {
  process.loadEnvFile?.("../../.env");
} catch {
  // .env is optional in CI/production where env vars are injected directly
}
import {
  readGtin, missingSubject, prescriptionHeading, prescriptionNarration, prescriptionRetry, UI_TRANSLATIONS,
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
import { adultFeverGuide, isFeverQuestion, hasUnreadableText, prescriptionSections, hasPrescriptionEvidence, possiblePrescription, splitEvidence, recoverBrand, unrelatedPack, REAL_BRANDS, FICTIONAL_SAMPLES, evaluatePlayback, evaluateScan } from "@ohomed/domain";
import { getLocalizedUiStrings, localizeScanResponse, warmAllLocales } from "./i18n/translator.js";
import { parseAndValidateImageDataUrl } from "./media/validate.js";
import { getSarvamStatus, sarvamClient, type RxTrace } from "./sarvam/client.js";
import { createSession, createVoiceTurn, getSession, getVoiceTurn, revokeSession, signSessionToken, verifySessionToken, type StoredScanSession } from "./store.js";

// Only trust catalogue IDs from the operator's reviewed GTIN mapping.
const barcodeIndex = new Map<string,string>();
for (const [raw,id] of Object.entries(JSON.parse(process.env.OHOMED_GTIN_MAP ?? "{}"))) {
  const code = readGtin(raw);
  if (!code || typeof id !== "string" || REAL_BRANDS[id]?.labelStatus !== "current" ||
      barcodeIndex.has(code)) throw new Error("Invalid or duplicate GTIN mapping");
  barcodeIndex.set(code,id);
}

// Test-only response metrics. Never include provider payloads or session identifiers.
function rxTrace(res: ServerResponse): RxTrace | undefined {
  if (process.env.OHOMED_RX_TRIAL !== "1") return;
  const started = performance.now();
  return (stage,count) => {
    const elapsed = Math.round(performance.now() - started);
    const detail = count === undefined ? "" : ';desc="' + count + '"';
    res.appendHeader("Server-Timing", "rx-" + stage + ";dur=" + elapsed + detail);
  };
}

function documentIntent(text:string) {
  if (/^(?:(?:which|what) (?:lab )?tests (?:are listed|are there)|list (?:the )?(?:lab )?tests)(?: after (?:three|3) months)?$/.test(text)) return "test";
  if (/^(?:read|list|show) (?:the )?medicines$/.test(text)) return "medicine";
  if (/^(?:read|list|show) (?:the )?instructions$/.test(text)) return "care";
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
      let documentPartial = false;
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
        const trace = isPack ? undefined : rxTrace(res);
        const doc = await sarvamClient.parseDocument({
          trace,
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
          trace?.(detectedSubject ? "wrong-subject" : evidence.ambiguous ? "ambiguous" : "rejected");
          const rejected = missingSubject(isPack ? "pack" : "prescription",parsed.data.locale,randomUUID(),1,
            unclear || (!isPack && possiblePrescription(text)), detectedSubject);
          if (!isPack && !detectedSubject) rejected.uncertainty!.readingIssue =
            doc.readingIssue ?? (possiblePrescription(text) ? "text" : undefined);
          sendJson(res,200,rejected);
          return;
        }
        if (isPack) {
          const code = readGtin(parsed.data.gtin ?? "");
          extractedPack = {...fields, rawText:text, barcodeProductId:code ? barcodeIndex.get(code) : undefined};
        } else {
          documentPartial = hasUnreadableText(text);
          documentSections = prescriptionSections(text);
          trace?.(documentSections.length ? "sections" : "no-sections",documentSections.length);
          trace?.("retained-lines",documentSections.reduce((n,s)=>n+s.lines.length,0));
          if (!documentSections.length) {
            const rejected = missingSubject("prescription",parsed.data.locale,randomUUID(),1,true);
            rejected.uncertainty!.readingIssue = "text";
            sendJson(res,200,rejected);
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
        documentSections, documentPartial,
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
      if (documentQuestion && !current.documentText) {
        sendError(res,400,"INVALID_INPUT","Scan a prescription first.");
        return;
      }
      if ((documentQuestion || followUp) && !parsed.data.choice && !getSarvamStatus().liveEnabled) {
        sendError(res,503,"VOICE_UNAVAILABLE","Voice recognition is unavailable.");
        return;
      }
      if (followUp && (!current.product || current.documentText || (!parsed.data.choice && !session.packViews && session.sampleId!=="sample_clear_otc"))) {
        sendError(res, 400, "INVALID_INPUT", "Scan a labelled product first.");
        return;
      }
      const {choice,locale,previousTurnId} = parsed.data;
      const documentChoice = choice && ["medicine","test","care","unclear"].includes(choice);
      if (choice && ((!documentQuestion && !followUp) || documentQuestion !== documentChoice)) {
        sendError(res,400,"INVALID_INPUT","Invalid scan topic.");
        return;
      }
      const transcription = choice ? {transcript:"",provider:"mock",needsConfirmation:false} :
        await sarvamClient.transcribeSpeech({
        keyterms: followUp && current.product ? [
          current.product.brandName, ...current.product.genericIngredients.map(i => i.name),
        ] : undefined,
        audioBase64: parsed.data.audioBase64!,
        locale: parsed.data.locale,
        }).catch(()=>undefined);
      if (!transcription) {
        sendError(res,503,"VOICE_UNAVAILABLE","Voice recognition is unavailable.");
        return;
      }
      if (followUp || documentQuestion) {
        const previous = previousTurnId && getVoiceTurn(previousTurnId);
        const prior = previous && previous.scanId === session.scanId && previous.revision === session.revision &&
          previous.locale === locale && previous.private === documentQuestion ? previous : undefined;
        const words = transcription.transcript.trim().toLowerCase().replace(/[?.!]+$/, "");
        if (!choice && !transcription.needsConfirmation && prior && /^(?:repeat(?: that)?|again|say that again|what did you say)$/.test(words)) {
          sendJson(res,200,{...transcription,topic:"clarify",answer:prior.text,guide:prior.guide,showTopics:prior.showTopics,turnId:previousTurnId});
          return;
        }
        const generalFever = !choice && locale === "en" && !transcription.needsConfirmation &&
          isFeverQuestion(words);
        if (generalFever) {
          const guide = adultFeverGuide();
          if (guide) {
            const answer = "I can explain two common fever medicines. A pharmacist can help you choose safely.";
            const turnId = createVoiceTurn({scanId:session.scanId, revision:session.revision,
              locale, text:answer, private:documentQuestion, guide});
            sendJson(res,200,{...transcription,topic:"clarify",answer,guide,turnId});
            return;
          }
        }
        // Do not resolve "which one" against the scanned product or the
        // prescription's list of tests after showing a general guide.
        const referGuide = generalFever || (!choice && !transcription.needsConfirmation &&
          !!prior?.guide && /\b(?:which one|which of (?:these|them)|first one|second one|both|either|paracetamol|ibuprofen)\b/.test(words));
        let classified: Awaited<ReturnType<typeof sarvamClient.classifyQuestion>> | undefined;
        if (documentQuestion && !transcription.needsConfirmation && !referGuide) {
          const ordinal = words.match(/^(?:what about |which is |the )?(?:the )?(first|second|third|fourth) (?:one|test)$/)?.[1];
          const direct = choice ?? (locale === "en" ? documentIntent(words) : undefined);
          if (!direct && !(ordinal && locale === "en")) {
            classified = await sarvamClient.classifyQuestion(transcription.transcript,true,parsed.data.previousTopic);
          }
          const kind = direct ?? classified;
          const lines = current.documentSections?.find(section=>section.kind===kind)?.lines ?? [];
          let items:string[]|undefined;
          let answer:string|undefined;
          if (ordinal && locale === "en") {
            const index = ["first","second","third","fourth"].indexOf(ordinal);
            const item = prior?.items?.[index];
            answer = item ? "The "+ordinal+" listed test is "+item+"." : "I do not have that item. Which test do you mean?";
            items = prior?.items;
          } else if (kind === "test" || kind === "medicine" || kind === "care") {
            const heading = prescriptionHeading(locale,kind);
            if (kind === "test") {
              // Only separate unambiguous test abbreviations for ordinal references.
              const names = lines.flatMap(line=>line.split(/[,;]/).map(name=>name.trim()));
              if (names.every(name=>/^[A-Z][A-Z0-9]{1,9}$/.test(name) || /^after \d+ months?$/i.test(name)))
                items = names.filter(name=>/^[A-Z][A-Z0-9]{1,9}$/.test(name));
            }
            const timing = locale === "en" && !choice && words.includes("after");
            answer = lines.length ? prescriptionNarration(locale,kind,timing && items?.length ? items : lines) +
              (timing ? "\nI can’t confirm when these tests are due." : "") :
              heading + " · " + UI_TRANSLATIONS[locale].cannotConfirm;
          }
          if (answer) {
            const showTopics = !ordinal && !lines.length;
            const turnId=createVoiceTurn({scanId:session.scanId,revision:session.revision,locale,text:answer,private:true,items,showTopics});
            sendJson(res,200,{...transcription,topic:"clarify",answer,turnId,showTopics});
            return;
          }
        }
        const intent = referGuide ? "refer" : choice === "unclear" ? "precautions" :
          choice === "uses" || choice === "ingredients" || choice === "precautions" || choice === "side_effects" ? choice :
          transcription.needsConfirmation ? "clarify" :
          classified ?? await sarvamClient.classifyQuestion(transcription.transcript, documentQuestion, parsed.data.previousTopic);
        if (documentQuestion && intent === "read") {
          // Voice recognition never grants permission to speak private text.
          sendJson(res,200,{...transcription,showDocument:true});
          return;
        }
        const topic = intent === "read" || intent === "medicine" || intent === "test" || intent === "care" ? "clarify" : intent;
        if (documentQuestion && topic==="clarify") {
          const answer = prescriptionRetry[locale];
          const turnId = createVoiceTurn({scanId:session.scanId,revision:session.revision,locale,text:answer,private:true,showTopics:true});
          sendJson(res,200,{...transcription,topic,answer,turnId,showTopics:true});
          return;
        }
        const request: PlaybackRequest = { scanId:session.scanId, speed:"normal", section:topic,
          locale:parsed.data.locale };
        const playback = evaluatePlayback(current, request);
        if (!playback.allowed || !playback.textToSpeak) {
          sendError(res,403,"PLAYBACK_BLOCKED","Cannot answer this question.");
          return;
        }
        const clip = speechClip(playback.textToSpeak, request, true,
          session.packViews && ["uses","ingredients","precautions","side_effects"].includes(topic) ? current : undefined);
        await clip.translated;
        const turnId = clip.narration ? createVoiceTurn({scanId:session.scanId,revision:session.revision,locale:parsed.data.locale,text:clip.narration,private:documentQuestion}) : undefined;
        sendJson(res,200,{...transcription,topic,answer:clip.narration,turnId});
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
        session.documentPartial = undefined;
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
        const trace = rxTrace(res);
        const doc = await sarvamClient.parseDocument({
          trace,
          imageBase64:validated.base64, mimeType:validated.mimeType, locale:session.locale,
          mode:"mixed", scanMode:"prescription",
        });
        const text = doc.extracted?.prescriptionSummary ?? "";
        const detectedSubject = doc.detectedSubject ?? (!doc.extracted?.isPrescription && Boolean(
          doc.extracted?.brandName || doc.extracted?.ingredients?.length || doc.extracted?.strength || doc.extracted?.formulation
        ) ? "pack" as const : undefined);
        if (detectedSubject || doc.extracted?.unclearSubject || !doc.extracted?.isPrescription || !hasPrescriptionEvidence(text)) {
          trace?.(detectedSubject ? "wrong-subject" : "rejected");
          const rejected = missingSubject("prescription",session.locale,randomUUID(),1,
            !!doc.extracted?.unclearSubject || possiblePrescription(text), detectedSubject);
          if (!detectedSubject) rejected.uncertainty!.readingIssue = doc.readingIssue ?? (possiblePrescription(text) ? "text" : undefined);
          sendJson(res,200,rejected);
          return;
        }
        const sections = prescriptionSections(text);
        trace?.(sections.length ? "sections" : "no-sections",sections.length);
        trace?.("retained-lines",sections.reduce((n,s)=>n+s.lines.length,0));
        if (!sections.length) {
          const rejected = missingSubject("prescription",session.locale,randomUUID(),1,true);
          rejected.uncertainty!.readingIssue = "text";
          sendJson(res,200,rejected);
          return;
        }
        session.hasPrescription = true;
        session.documentSections = sections;
        session.documentPartial = hasUnreadableText(text);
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
      if (parsed.data.documentTopic) {
        const {documentTopic,locale,confirmedPrivatePlayback,section,turnId,revision} = parsed.data;
        const lines = current.documentSections?.find(item=>item.kind===documentTopic)?.lines;
        if (!confirmedPrivatePlayback || section!=="clarify" || turnId || revision!==session.revision || !lines?.length) {
          sendError(res,403,"PLAYBACK_BLOCKED","Choose a section of the current prescription.");
          return;
        }
        const textToSpeak=prescriptionNarration(locale,documentTopic,lines);
        const clip=turnSpeech(textToSpeak,parsed.data);
        if (parsed.data.stream) { await clip.send(res); return; }
        while (!clip.done) await clip.changed;
        sendJson(res,200,{allowed:!clip.failed,locale,textToSpeak,revision});
        return;
      }
      if (parsed.data.turnId) {
        const turn = getVoiceTurn(parsed.data.turnId);
        if (!turn || turn.scanId !== session.scanId || turn.revision !== session.revision || turn.locale !== parsed.data.locale) {
          sendError(res,409,"STALE_REVISION","This answer is no longer current.");
          return;
        }
        if (turn.private && !parsed.data.confirmedPrivatePlayback) {
          sendError(res,403,"PLAYBACK_BLOCKED","Private playback needs confirmation.");
          return;
        }
        const exact = turnSpeech(turn.text,parsed.data,!turn.private);
        if (parsed.data.stream) { await exact.send(res); return; }
        while (!exact.done) await exact.changed;
        sendJson(res,200,{allowed:!exact.failed,locale:parsed.data.locale,textToSpeak:turn.text,revision:session.revision});
        return;
      }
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
