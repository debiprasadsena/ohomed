import { useEffect, useRef, useState } from "react";
import { ArrowRight, AudioLines, Camera, Mic, RotateCcw, ScanLine, Square, Upload, X } from "lucide-react";
import type { LocaleCode, ScanStateResponse } from "@ohomed/contracts";
import { AnimatedSymbol } from "./components/AnimatedSymbol";
import { LanguagePill } from "./components/LanguagePill";
import { LanguageWheelPicker } from "./components/LanguageWheelPicker";
import { apiClient } from "./lib/api";
import { cameraController, mediaPlayer, pickImageFile, voiceRecorder } from "./lib/media";

const DEFAULT_STRINGS = {
  loaderText: "Hear your medicine clearly",
  chooseLanguageTitle: "Choose your native language",
  scrollHint: "Scroll to see more languages",
  continueBtn: "Continue",
  homeHeadline: "Understand your medicine.",
  pointAtPack: "Point at any pack",
  hearVerifiedFacts: "Hear verified facts in your language",
  scanMedicine: "Scan",
  uploadPhoto: "Upload",
  trySample: "Try a sample",
  confirmDoseFooter: "Always confirm doses with a doctor or pharmacist.",
  alignPackHint: "Hold the medicine inside the box",
  packSteadyHint: "Scanning...",
  capturePack: "Capture",
  ohoSpeaking: "Oho is speaking",
  youSpeaking: "You are speaking...",
  confirmDetail: "Confirm one detail",
  checkPharmacist: "Check with a pharmacist",
  verifiedResult: "Verified result",
  lookAtPack: "Look at your pack.",
  cannotConfirm: "I cannot confirm this.",
  hereIsWhatIFound: "Here is what I found.",
  cantTell: "Not sure",
  partialStripTitle: "Partial strip or loose tablets",
  partialStripBody: "Only a few tablets are visible. Upload your prescription so I can confirm this medicine safely.",
  uploadPrescription: "Prescription",
  noPrescriptionSpeak: "Speak",
  tapToSpeak: "Speak",
  stopAndSendVoice: "Send",
  listeningVoice: "Listening... speak now",
  youSaid: "You said",
  ingredient: "Ingredient",
  directions: "Directions",
  rxDirectionsValue: "As prescribed by your doctor",
  limit: "Limit",
  source: "Source",
  listen: "Listen",
  stopSpeaking: "Stop",
  findPharmacist: "Find nearby pharmacist or doctor",
  generalInfoFooter: "General information, not a prescription.",
  sampleClearOtc: "Clear strip (FictiRelief 500)",
  sampleLookalike: "Look-alike conflict (500 vs 850)",
  sampleHandwrittenRx: "Handwritten prescription",
  sampleRetired: "Retired label (Blocked)",
};

const SAVED_LOCALE_KEY = "ohomed_locale";
const UI_CACHE_PREFIX = "ohomed_i18n_v4_";
const VALID_LOCALES: LocaleCode[] = [
  "en",
  "hi",
  "or",
  "ml",
  "kn",
  "te",
  "ta",
  "mr",
  "bn",
  "gu",
  "pa",
];
const uiMemoryCache = new Map<LocaleCode, Record<string, string>>([["en", DEFAULT_STRINGS]]);

function getSavedLocale(): LocaleCode | null {
  try {
    const raw = localStorage.getItem(SAVED_LOCALE_KEY) as LocaleCode | null;
    return raw && VALID_LOCALES.includes(raw) ? raw : null;
  } catch {
    return null;
  }
}

function readCachedUi(loc: LocaleCode): Record<string, string> {
  const mem = uiMemoryCache.get(loc);
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(`${UI_CACHE_PREFIX}${loc}`);
    if (raw) {
      const parsed = { ...DEFAULT_STRINGS, ...(JSON.parse(raw) as Record<string, string>) };
      uiMemoryCache.set(loc, parsed);
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_STRINGS;
}

function writeCachedUi(loc: LocaleCode, strings: Record<string, string>) {
  const merged = { ...DEFAULT_STRINGS, ...strings };
  uiMemoryCache.set(loc, merged);
  try {
    localStorage.setItem(`${UI_CACHE_PREFIX}${loc}`, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
  return merged;
}

export function App() {
  const savedOnBoot = useRef<LocaleCode | null>(getSavedLocale());
  const [locale, setLocaleState] = useState<LocaleCode>(() => savedOnBoot.current ?? "en");
  const [ui, setUi] = useState<Record<string, string>>(() =>
    readCachedUi(savedOnBoot.current ?? "en")
  );
  const [phase, setPhase] = useState<"loading" | "onboarding" | "home" | "camera" | "scan">("loading");
  const [samplesOpen, setSamplesOpen] = useState(false);

  const [activeScan, setActiveScan] = useState<ScanStateResponse | null>(null);
  const [previewImageUri, setPreviewImageUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [packReady, setPackReady] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const handleCaptureRef = useRef<() => Promise<void>>(async () => {});

  const t = (key: keyof typeof DEFAULT_STRINGS) => ui[key] ?? DEFAULT_STRINGS[key];

  const loadLocaleFromServer = async (next: LocaleCode, currentScanId?: string) => {
    try {
      const res = await apiClient.getUiStrings(next);
      const merged = writeCachedUi(next, res.strings);
      setUi(merged);
      if (currentScanId) {
        const localizedScan = await apiClient.getScan(currentScanId, next);
        setActiveScan(localizedScan);
      }
    } catch {
      // Keep cached/current strings if offline
    }
  };

  const setLocale = (next: LocaleCode) => {
    mediaPlayer.stop();
    setIsSpeaking(false);
    setLocaleState(next);
    setUi(readCachedUi(next));
    if (phase !== "onboarding") {
      try {
        localStorage.setItem(SAVED_LOCALE_KEY, next);
      } catch {
        // ignore storage errors
      }
    }
    void loadLocaleFromServer(next, activeScan?.scanId);
  };

  const completeOnboarding = () => {
    try {
      localStorage.setItem(SAVED_LOCALE_KEY, locale);
    } catch {
      // ignore storage errors
    }
    setPhase("home");
  };

  useEffect(() => {
    const saved = savedOnBoot.current;
    if (saved) {
      void loadLocaleFromServer(saved);
    }
    const timer = setTimeout(() => {
      setPhase(saved ? "home" : "onboarding");
    }, saved ? 650 : 1400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        mediaPlayer.stop();
        cameraController.stop();
        setIsSpeaking(false);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (phase !== "camera") {
      cameraController.stop();
      setPackReady(false);
      return;
    }
    setCameraError(null);
    setPackReady(false);
    if (!videoRef.current) return;
    let cancelled = false;
    cameraController.start(videoRef.current).catch((err) => {
      if (cancelled) return;
      setCameraError(
        err instanceof Error
          ? err.message
          : "Camera permission declined or unavailable. Use upload instead."
      );
    });

    // Auto-capture when a medicine pack with clear printed detail is held steady in frame
    const probe = document.createElement("canvas");
    probe.width = 120;
    probe.height = 144;
    const ctx = probe.getContext("2d", { willReadFrequently: true });
    let prevLuma: Uint8Array | null = null;
    let steadyCount = 0;
    let warmup = 0;

    const timer = window.setInterval(() => {
      if (cancelled || !ctx || !videoRef.current) return;
      const v = videoRef.current;
      if (!v.videoWidth || !v.videoHeight || v.readyState < 2) return;
      warmup += 1;
      if (warmup < 2) return;

      const cropW = Math.floor(v.videoWidth * 0.56);
      const cropH = Math.floor(v.videoHeight * 0.48);
      const sx = Math.floor((v.videoWidth - cropW) / 2);
      const sy = Math.floor((v.videoHeight - cropH) / 2);
      ctx.drawImage(v, sx, sy, cropW, cropH, 0, 0, probe.width, probe.height);

      const pixels = ctx.getImageData(0, 0, probe.width, probe.height).data;
      const total = probe.width * probe.height;
      const luma = new Uint8Array(total);
      for (let i = 0; i < total; i++) {
        const p = i * 4;
        luma[i] = (pixels[p]! * 3 + pixels[p + 1]! * 6 + pixels[p + 2]!) / 10;
      }

      // Edge/detail score across rows & cols
      let edgeSum = 0;
      for (let y = 1; y < probe.height - 1; y += 2) {
        const row = y * probe.width;
        for (let x = 1; x < probe.width - 1; x += 2) {
          edgeSum +=
            Math.abs(luma[row + x]! - luma[row + x - 1]!) +
            Math.abs(luma[row + x]! - luma[row - probe.width + x]!);
        }
      }
      const avgEdge = edgeSum / (total / 4);

      let avgDiff = 999;
      if (prevLuma) {
        let diffSum = 0;
        for (let i = 0; i < total; i += 2) {
          diffSum += Math.abs(luma[i]! - prevLuma[i]!);
        }
        avgDiff = diffSum / (total / 2);
      }
      prevLuma = luma;

      const hasDetail = avgEdge > 9;
      const isSteady = avgDiff < 14;
      if (hasDetail && isSteady) {
        steadyCount += 1;
        setPackReady(true);
        if (steadyCount >= 2) {
          window.clearInterval(timer);
          void handleCaptureRef.current();
        }
      } else {
        steadyCount = 0;
        setPackReady(false);
      }
    }, 360);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      cameraController.stop();
    };
  }, [phase]);

  const startScan = async (params: {
    source: "camera" | "upload" | "sample";
    sampleId?: string;
    imageUri?: string;
    imageDataUrl?: string;
  }) => {
    setBusy(true);
    setError(null);
    setCameraError(null);
    setSamplesOpen(false);
    cameraController.stop();
    try {
      const scan = await apiClient.createScan({
        source: params.source,
        sampleId: params.sampleId,
        imageDataUrl: params.imageDataUrl,
        consentAccepted: true,
        locale,
      });
      setPreviewImageUri(params.imageUri ?? null);
      setActiveScan(scan);
      setPhase("scan");
      void playScanAudio(scan);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not start scan.";
      if (phase === "camera") setCameraError(msg);
      else setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = async () => {
    const picked = await pickImageFile();
    if (!picked) return;
    await startScan({
      source: "upload",
      imageUri: picked.previewUrl,
      imageDataUrl: picked.dataUrl,
    });
  };

  const handleCapture = async () => {
    if (!videoRef.current) return;
    const frame = cameraController.capture(videoRef.current);
    if (!frame) {
      setCameraError("Hold steady or upload a photo instead.");
      return;
    }
    await startScan({
      source: "camera",
      imageUri: frame.previewUrl,
      imageDataUrl: frame.dataUrl,
    });
  };
  handleCaptureRef.current = handleCapture;

  const playScanAudio = async (
    scan: ScanStateResponse,
    speed: "normal" | "slower" = "normal"
  ) => {
    const section =
      scan.status === "unresolved" ||
      scan.status === "needs_clarification" ||
      scan.status === "needs_prescription"
        ? "help"
        : scan.personalPrescription?.verificationState === "simulated_verified"
          ? "personal_prescription"
          : "product";
    try {
      const res = await apiClient.requestPlayback(scan.scanId, {
        scanId: scan.scanId,
        locale,
        speed,
        section,
        confirmedPrivatePlayback: section === "personal_prescription",
      });
      if (!res.allowed || !res.textToSpeak) {
        return;
      }
      setIsSpeaking(true);
      if (res.audioBase64) {
        mediaPlayer.playBase64(res.audioBase64, speed, () => setIsSpeaking(false));
      } else {
        mediaPlayer.speakFallback(res.textToSpeak, res.locale, speed, () => setIsSpeaking(false));
      }
    } catch {
      setIsSpeaking(false);
    }
  };

  const submitAnswer = async (answerValue: string, cantTell = false) => {
    if (!activeScan?.question) return;
    if (answerValue === "rescan_back") {
      mediaPlayer.stop();
      setIsSpeaking(false);
      setPhase("camera");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await apiClient.submitAnswer(activeScan.scanId, {
        questionId: activeScan.question.id,
        revision: activeScan.question.revision,
        answerValue,
        cantTell,
      });
      setActiveScan(updated);
      void playScanAudio(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit answer.");
    } finally {
      setBusy(false);
    }
  };

  const handleUploadPrescription = async () => {
    if (!activeScan) return;
    const picked = await pickImageFile();
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await apiClient.attachPrescription(activeScan.scanId, {
        revision: activeScan.revision,
        prescriptionDataUrl: picked.dataUrl,
      });
      setActiveScan(updated);
      void playScanAudio(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read prescription.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeclinePrescription = async () => {
    if (!activeScan) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await apiClient.attachPrescription(activeScan.scanId, {
        revision: activeScan.revision,
        declined: true,
      });
      setActiveScan(updated);
      void playScanAudio(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue.");
    } finally {
      setBusy(false);
    }
  };

  const toggleVoiceAnswer = async () => {
    if (!activeScan?.question) return;
    setError(null);
    if (!isRecording) {
      try {
        mediaPlayer.stop();
        setIsSpeaking(false);
        setVoiceTranscript(null);
        await voiceRecorder.start();
        setIsRecording(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Microphone unavailable.");
      }
      return;
    }

    setIsRecording(false);
    setBusy(true);
    try {
      const audioBase64 = await voiceRecorder.stop();
      const stt = await apiClient.transcribeVoice(activeScan.scanId, {
        questionId: activeScan.question.id,
        revision: activeScan.revision,
        locale,
        audioBase64,
      });
      setVoiceTranscript(stt.transcript);
      if (stt.transcript.trim()) {
        const updated = await apiClient.submitAnswer(activeScan.scanId, {
          questionId: activeScan.question.id,
          revision: activeScan.revision,
          answerValue: stt.transcript.trim(),
          cantTell: false,
        });
        setActiveScan(updated);
        void playScanAudio(updated);
      } else {
        setError("Could not hear clearly. Please speak again or choose an option.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voice transcription failed.");
    } finally {
      setBusy(false);
    }
  };

  const toggleSpeak = async (speed: "normal" | "slower" = "normal") => {
    if (!activeScan) return;
    if (isSpeaking && speed === "normal") {
      mediaPlayer.stop();
      setIsSpeaking(false);
      return;
    }
    setError(null);
    await playScanAudio(activeScan, speed);
  };

  const restartToHome = async () => {
    mediaPlayer.stop();
    cameraController.stop();
    setIsSpeaking(false);
    if (activeScan?.scanId) {
      try {
        await apiClient.revokeSession(activeScan.scanId);
      } catch {
        // ignore cleanup network errors
      }
    }
    setActiveScan(null);
    setPreviewImageUri(null);
    setError(null);
    setPhase("home");
  };

  const sampleOptions = [
    { id: "sample_clear_otc", title: t("sampleClearOtc") },
    { id: "sample_lookalike_conflict", title: t("sampleLookalike") },
    { id: "sample_handwritten_rx", title: t("sampleHandwrittenRx") },
    { id: "sample_retired_label", title: t("sampleRetired") },
  ];

  if (phase === "loading") {
    return (
      <div className="sage-mesh">
        <div className="page-shell" style={{ justifyContent: "center", alignItems: "center" }}>
          <AnimatedSymbol mode="loading" />
          <p style={{ fontSize: 16, fontWeight: 600, color: "var(--primary)" }}>
            {t("loaderText")}
          </p>
        </div>
      </div>
    );
  }

  if (phase === "onboarding") {
    return (
      <div className="sage-mesh">
        <div className="page-shell">
          <div style={{ display: "flex", justifyContent: "center" }}>
            <AnimatedSymbol mode="header" />
          </div>

          <div className="center-col" style={{ gap: 24 }}>
            <h1 className="headline" style={{ fontSize: 30 }}>
              {t("chooseLanguageTitle")}
            </h1>
            <LanguageWheelPicker value={locale} onChange={setLocale} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
            <button type="button" className="btn-primary" onClick={completeOnboarding}>
              <span>{t("continueBtn")}</span>
              <ArrowRight size={19} strokeWidth={2.2} />
            </button>
            <span className="footer-note">{t("scrollHint")}</span>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "camera") {
    return (
      <div className="camera-root">
        {!cameraError ? <video ref={videoRef} playsInline muted className="camera-video" /> : null}
        <div className="camera-overlay">
          <div className="top-bar">
            <span className="wordmark wordmark--light">OhoMed</span>
            <LanguagePill locale={locale} onChange={setLocale} />
          </div>

          <div className="center-col">
            <div className={`focus-zone ${packReady ? "focus-zone--ready" : ""}`}>
              {!cameraError ? <div className="scan-beam" /> : null}
            </div>
            <p style={{ color: "#ffffff", fontSize: 15, fontWeight: 600 }}>
              {cameraError ?? (packReady ? t("packSteadyHint") : t("alignPackHint"))}
            </p>
          </div>

          <div className="bottom-bar">
            <button
              type="button"
              className="btn-circle"
              onClick={restartToHome}
              aria-label="Cancel"
            >
              <X size={20} strokeWidth={2.2} />
            </button>

            {!cameraError ? (
              <button
                type="button"
                className="btn-primary"
                style={{ width: "auto", minWidth: 184 }}
                disabled={busy}
                onClick={handleCapture}
              >
                <Camera size={19} strokeWidth={2.2} />
                <span>{t("capturePack")}</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                style={{ width: "auto", minWidth: 184 }}
                disabled={busy}
                onClick={handleUpload}
              >
                <Upload size={19} strokeWidth={2.2} />
                <span>{t("uploadPhoto")}</span>
              </button>
            )}

            <button
              type="button"
              className="btn-circle"
              disabled={busy}
              onClick={handleUpload}
              aria-label={t("uploadPhoto")}
            >
              <Upload size={20} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "scan" && activeScan) {
    return (
      <div className="sage-mesh">
        <div className="page-shell">
          <div className="top-bar">
            <span className="wordmark">OhoMed</span>
            <LanguagePill locale={locale} onChange={setLocale} />
          </div>

          <div className="center-col">
            <button
              type="button"
              className="speaking-orb-wrap"
              onClick={() => {
                if (activeScan.status === "needs_clarification" && activeScan.question?.inputModes.includes("voice")) {
                  void toggleVoiceAnswer();
                } else if (activeScan.status === "identified" || activeScan.status === "unresolved") {
                  void toggleSpeak("normal");
                }
              }}
              aria-label={
                isRecording
                  ? t("stopAndSendVoice")
                  : isSpeaking
                    ? t("stopSpeaking")
                    : activeScan.status === "needs_clarification"
                      ? t("tapToSpeak")
                      : t("listen")
              }
            >
              {isRecording ? (
                <>
                  <span className="user-speaking-ring" />
                  <span className="user-speaking-ring user-speaking-ring--delay" />
                </>
              ) : isSpeaking ? (
                <>
                  <span className="speaking-ring" />
                  <span className="speaking-ring speaking-ring--delay" />
                </>
              ) : null}
              <div
                className={`orb-inner ${isRecording ? "orb-inner--recording" : isSpeaking ? "orb-inner--active" : ""}`}
                style={{ width: 112, height: 112, position: "relative", zIndex: 1 }}
              >
                {isRecording ? (
                  <div className="dotted-wave" aria-label={t("youSpeaking")}>
                    <span className="dotted-dot" />
                    <span className="dotted-dot" />
                    <span className="dotted-dot" />
                    <span className="dotted-dot" />
                    <span className="dotted-dot" />
                    <span className="dotted-dot" />
                    <span className="dotted-dot" />
                  </div>
                ) : isSpeaking ? (
                  <div className="speaking-wave" aria-label={t("ohoSpeaking")}>
                    <span className="speaking-bar" />
                    <span className="speaking-bar" />
                    <span className="speaking-bar" />
                    <span className="speaking-bar" />
                    <span className="speaking-bar" />
                    <span className="speaking-bar" />
                    <span className="speaking-bar" />
                  </div>
                ) : activeScan.status === "needs_clarification" &&
                  activeScan.question?.inputModes.includes("voice") ? (
                  <Mic size={36} color="var(--primary)" strokeWidth={2} />
                ) : (
                  <AudioLines size={40} color="var(--text-primary)" strokeWidth={2} />
                )}
              </div>
            </button>
            <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-secondary)" }}>
              {isRecording
                ? t("youSpeaking")
                : isSpeaking
                  ? t("ohoSpeaking")
                  : activeScan.status === "needs_prescription"
                    ? t("partialStripTitle")
                    : activeScan.status === "needs_clarification"
                      ? t("confirmDetail")
                      : activeScan.status === "unresolved"
                        ? t("checkPharmacist")
                        : t("verifiedResult")}
            </span>
            <h1 className="headline" style={{ fontSize: 26 }}>
              {activeScan.status === "needs_prescription"
                ? t("partialStripTitle")
                : activeScan.status === "needs_clarification"
                  ? t("lookAtPack")
                  : activeScan.status === "unresolved"
                    ? t("cannotConfirm")
                    : t("hereIsWhatIFound")}
            </h1>
          </div>

          {previewImageUri ? (
            <img
              src={previewImageUri}
              alt="Pack preview"
              style={{
                width: "100%",
                height: 110,
                objectFit: "contain",
                borderRadius: 14,
                background: "var(--surface-muted)",
              }}
            />
          ) : null}

          {activeScan.status === "needs_prescription" ? (
            <div className="card">
              <p style={{ fontSize: 16, lineHeight: 1.45 }}>{t("partialStripBody")}</p>
              <button
                type="button"
                className="btn-primary"
                disabled={busy}
                onClick={handleUploadPrescription}
              >
                <Upload size={19} strokeWidth={2.2} />
                <span>{t("uploadPrescription")}</span>
              </button>
              <button
                type="button"
                className="btn-soft"
                disabled={busy}
                onClick={handleDeclinePrescription}
              >
                <Mic size={18} strokeWidth={2.2} />
                <span>{t("noPrescriptionSpeak")}</span>
              </button>
            </div>
          ) : null}

          {activeScan.status === "needs_clarification" && activeScan.question ? (
            <div className="card">
              <p style={{ fontSize: 16, lineHeight: 1.4 }}>{activeScan.question.prompt}</p>
              {voiceTranscript ? (
                <p style={{ fontSize: 13, color: "var(--text-secondary)", textAlign: "center" }}>
                  {t("youSaid")}: "{voiceTranscript}"
                </p>
              ) : null}
              {activeScan.question.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="btn-soft"
                  disabled={busy}
                  onClick={() => submitAnswer(opt.value, false)}
                >
                  {opt.label}
                </button>
              ))}
              {activeScan.question.allowCantTell ? (
                <button
                  type="button"
                  className="btn-amber-link"
                  disabled={busy}
                  onClick={() => submitAnswer("cant_tell", true)}
                >
                  {t("cantTell")}
                </button>
              ) : null}
            </div>
          ) : null}

          {activeScan.status === "unresolved" && activeScan.uncertainty ? (
            <div className="card">
              <h2 style={{ fontSize: 19, fontWeight: 800 }}>
                {activeScan.uncertainty.missingOrConflictingField}
              </h2>
              <p style={{ fontSize: 15, lineHeight: 1.45 }}>{activeScan.uncertainty.explanation}</p>
              <div className="divider" />
              <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
                {activeScan.uncertainty.nextUsefulAction}
              </p>
              {activeScan.uncertainty.offerPharmacistHelp ? (
                <a
                  href="https://www.google.com/maps/search/pharmacy+near+me"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-amber-link"
                  style={{ textDecoration: "none" }}
                >
                  {t("findPharmacist")}
                </a>
              ) : null}
            </div>
          ) : null}

          {activeScan.status === "identified" && activeScan.product ? (
            <div className="card">
              <h2 style={{ fontSize: 19, fontWeight: 800 }}>{activeScan.product.brandName}</h2>
              <div className="kv-row">
                <span className="kv-key">{t("ingredient")}</span>
                <span className="kv-val">
                  {activeScan.product.genericIngredients
                    .map((i) => `${i.name} ${i.strength}`)
                    .join(", ")}
                </span>
              </div>
              {activeScan.nonPrescription?.applicable ? (
                <>
                  <div className="kv-row">
                    <span className="kv-key">{t("directions")}</span>
                    <span className="kv-val">{activeScan.nonPrescription.directions}</span>
                  </div>
                  <div className="kv-row">
                    <span className="kv-key">{t("limit")}</span>
                    <span className="kv-val">{activeScan.nonPrescription.durationLimit}</span>
                  </div>
                </>
              ) : (
                <div className="kv-row">
                  <span className="kv-key">{t("directions")}</span>
                  <span className="kv-val">{t("rxDirectionsValue")}</span>
                </div>
              )}
              <div className="kv-row">
                <span className="kv-key">{t("source")}</span>
                <span className="kv-val">
                  {activeScan.learn?.sourceReference ?? activeScan.product.sourceRevision}
                </span>
              </div>
              {activeScan.learn?.precautions?.[0] ? (
                <>
                  <div className="divider" />
                  <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
                    {activeScan.learn.precautions[0]}
                  </p>
                </>
              ) : null}
            </div>
          ) : null}

          {error ? (
            <p style={{ color: "var(--danger)", fontSize: 14, fontWeight: 600, textAlign: "center" }}>
              {error}
            </p>
          ) : null}

          <div className="bottom-bar">
            <button
              type="button"
              className="btn-circle"
              onClick={restartToHome}
              aria-label="Close and start over"
            >
              <X size={20} strokeWidth={2.2} />
            </button>
            {activeScan.status === "needs_clarification" &&
            activeScan.question?.inputModes.includes("voice") ? (
              <button
                type="button"
                className="btn-primary"
                style={{ width: "auto", minWidth: 204 }}
                disabled={busy}
                onClick={toggleVoiceAnswer}
              >
                {isRecording ? <Square size={18} strokeWidth={2.2} /> : <Mic size={19} strokeWidth={2.2} />}
                <span>{isRecording ? t("stopAndSendVoice") : t("tapToSpeak")}</span>
              </button>
            ) : activeScan.status === "needs_prescription" ? (
              <button
                type="button"
                className="btn-primary"
                style={{ width: "auto", minWidth: 204 }}
                disabled={busy}
                onClick={handleDeclinePrescription}
              >
                <Mic size={19} strokeWidth={2.2} />
                <span>{t("noPrescriptionSpeak")}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: "auto", minWidth: 184 }}
                  onClick={() => toggleSpeak("normal")}
                >
                  {isSpeaking ? t("stopSpeaking") : t("listen")}
                </button>
                <button
                  type="button"
                  className="btn-circle"
                  onClick={() => toggleSpeak("slower")}
                  aria-label="Listen slower"
                >
                  <RotateCcw size={19} strokeWidth={2.2} />
                </button>
              </>
            )}
          </div>

          <p className="footer-note">{t("generalInfoFooter")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="sage-mesh">
      <div className="page-shell">
        <div className="top-bar">
          <span className="wordmark">OhoMed</span>
          <LanguagePill locale={locale} onChange={setLocale} />
        </div>

        <div className="center-col">
          <h1 className="headline">{t("homeHeadline")}</h1>

          <button
            type="button"
            className="orb-outer"
            onClick={() => setPhase("camera")}
            aria-label={t("scanMedicine")}
          >
            <span className="orb-inner">
              <ScanLine size={36} color="var(--primary)" strokeWidth={2.2} />
            </span>
          </button>

          <p style={{ fontSize: 18, fontWeight: 700 }}>{t("pointAtPack")}</p>
          <p style={{ fontSize: 15, color: "var(--text-secondary)" }}>
            {t("hearVerifiedFacts")}
          </p>
          {error ? (
            <p style={{ color: "var(--danger)", fontSize: 13, fontWeight: 600 }}>{error}</p>
          ) : null}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="action-card">
            <button
              type="button"
              className="btn-primary"
              disabled={busy}
              onClick={() => setPhase("camera")}
            >
              <ScanLine size={20} strokeWidth={2.2} />
              <span>{t("scanMedicine")}</span>
            </button>
            <button
              type="button"
              className="btn-amber-link"
              disabled={busy}
              onClick={handleUpload}
            >
              {t("uploadPhoto")}
            </button>
          </div>

          <div className="center-col" style={{ gap: 6 }}>
            <p className="footer-note">{t("confirmDoseFooter")}</p>
            <button
              type="button"
              style={{ fontSize: 13, fontWeight: 700, color: "var(--primary)" }}
              onClick={() => setSamplesOpen(true)}
            >
              {t("trySample")}
            </button>
          </div>
        </div>
      </div>

      {samplesOpen ? (
        <div className="sheet-backdrop" onClick={() => setSamplesOpen(false)}>
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-title">{t("trySample")}</div>
            {sampleOptions.map((s) => (
              <button
                key={s.id}
                type="button"
                className="sheet-option"
                disabled={busy}
                onClick={() => startScan({ source: "sample", sampleId: s.id })}
              >
                <span>{s.title}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
