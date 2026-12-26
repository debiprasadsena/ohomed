import { useEffect, useRef, useState } from "react";
import { ArrowRight, AudioLines, Camera, FileText, Image as ImageIcon, Mic, Pill, RotateCcw, ScanLine, Square, Upload, X } from "lucide-react";
import { UI_TRANSLATIONS, type LocaleCode, type ScanStateResponse } from "@ohomed/contracts";
import { AnimatedSymbol } from "./components/AnimatedSymbol";
import { MedicineMagnifierLoader } from "./components/MedicineMagnifierLoader";
import { LanguagePill } from "./components/LanguagePill";
import { LanguageWheelPicker } from "./components/LanguageWheelPicker";
import { apiClient, type ExtendedPlaybackResponse } from "./lib/api";
import { autoCropDocumentDataUrl, cameraController, isDataUrlBlurry, mediaPlayer, pickImageFile, voiceRecorder } from "./lib/media";

const DEFAULT_STRINGS = {
  loaderText: "Hear your medicine clearly",
  chooseLanguageTitle: "Choose your native language",
  scrollHint: "Scroll to see more languages",
  continueBtn: "Continue",
  goodMorning: "Good morning",
  goodAfternoon: "Good afternoon",
  goodEvening: "Good evening",
  homeHeadline: "Know your medicine",
  homeHealthHeadline: "Understand your health",
  storyStepMedicine: "Scan medicine",
  storyStepPrescription: "Scan prescription",
  storyStepListen: "Hear medicine details",
  homeScanListen: "Scan, listen",
  homeDoseGuidance: "Hear clear medicine and dose guidance",
  yourPrescription: "Your prescription",
  rescanPrescription: "Rescan prescription",
  rescanMedicine: "Rescan medicine",
  prescribedMedicines: "Medicines on prescription",
  homeSubtitle: "Get a better understanding of your medicines",
  medicineCardLabel: "Medicine",
  medicineCardHint: "Strip, box, or bottle",
  prescriptionCardHint: "Photo or PDF",
  pointAtPack: "Point at medicine or Rx",
  hearVerifiedFacts: "Try with medicine and prescriptions.",
  scanMedicine: "Scan",
  uploadPhoto: "Upload",
  trySample: "Try a sample",
  confirmDoseFooter: "Always confirm doses with a doctor or pharmacist.",
  alignPackHint: "Hold the medicine inside the box",
  alignRxHint: "Hold the full prescription inside the camera",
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
  closeBtn: "Close",
  findPharmacist: "Find nearby pharmacist or doctor",
  generalInfoFooter: "General information, not a prescription.",
  sampleClearOtc: "Clear strip (FictiRelief 500)",
  sampleLookalike: "Look-alike conflict (500 vs 850)",
  sampleHandwrittenRx: "Handwritten prescription",
  sampleRetired: "Retired label (Blocked)",
};

const SAVED_LOCALE_KEY = "ohomed_locale";
const UI_CACHE_PREFIX = "ohomed_i18n_v11_";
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
  const bundled = UI_TRANSLATIONS[loc];
  if (bundled) {
    const merged = { ...DEFAULT_STRINGS, ...bundled };
    uiMemoryCache.set(loc, merged);
    return merged;
  }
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
  const merged = {
    ...DEFAULT_STRINGS,
    ...strings,
    ...(loc === "en" ? {} : (UI_TRANSLATIONS[loc] ?? {})),
  };
  const isActuallyTranslated = loc === "en" || merged.homeHeadline !== DEFAULT_STRINGS.homeHeadline;
  if (isActuallyTranslated) {
    uiMemoryCache.set(loc, merged);
    try {
      localStorage.setItem(`${UI_CACHE_PREFIX}${loc}`, JSON.stringify(merged));
    } catch {
      // ignore storage errors
    }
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
  const [cameraTarget, setCameraTarget] = useState<"pack" | "prescription">("pack");
  const [lastScanMode, setLastScanMode] = useState<"pack" | "prescription">("pack");
  const [headerHidden, setHeaderHidden] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const guideBoxRef = useRef<HTMLDivElement | null>(null);
  const handleCaptureRef = useRef<() => Promise<void>>(async () => {});
  const voiceStoppingRef = useRef(false);
  const activeLocaleRef = useRef<LocaleCode>(savedOnBoot.current ?? "en");
  const localeTimerRef = useRef<number | null>(null);
  const playbackCacheRef = useRef<Map<string, ExtendedPlaybackResponse>>(new Map());
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const playbackEpochRef = useRef(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const stopAllAudio = () => {
    playbackEpochRef.current += 1;
    mediaPlayer.stop();
    setIsSpeaking(false);
  };

  const t = (key: keyof typeof DEFAULT_STRINGS) => ui[key] ?? DEFAULT_STRINGS[key];

  const getTimeGreetingKey = (): "goodMorning" | "goodAfternoon" | "goodEvening" => {
    const hour = new Date().getHours();
    if (hour < 12) return "goodMorning";
    if (hour < 17) return "goodAfternoon";
    return "goodEvening";
  };

  const loadLocaleFromServer = async (next: LocaleCode, currentScanId?: string) => {
    try {
      const res = await apiClient.getUiStrings(next);
      const merged = writeCachedUi(next, res.strings);
      if (activeLocaleRef.current === next) {
        setUi(merged);
      }
      if (currentScanId && activeLocaleRef.current === next) {
        const localizedScan = await apiClient.getScan(currentScanId, next);
        if (activeLocaleRef.current === next) {
          setActiveScan(localizedScan);
        }
      }
    } catch {
      // Keep cached/current strings if offline
    }
  };

  const setLocale = (next: LocaleCode) => {
    stopAllAudio();
    activeLocaleRef.current = next;
    setLocaleState(next);
    setUi(readCachedUi(next));
    if (phase !== "onboarding") {
      try {
        localStorage.setItem(SAVED_LOCALE_KEY, next);
      } catch {
        // ignore storage errors
      }
    }
    if (localeTimerRef.current !== null) {
      window.clearTimeout(localeTimerRef.current);
    }
    if (activeScan?.scanId) {
      localeTimerRef.current = window.setTimeout(() => {
        void loadLocaleFromServer(next, activeScan.scanId);
      }, 180);
    }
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
    }, saved ? 2500 : 2650);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y <= 20) {
        setHeaderHidden(false);
      } else if (y > lastY + 6) {
        setHeaderHidden(true);
      } else if (y < lastY - 6) {
        setHeaderHidden(false);
      }
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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
    if (phase !== "scan") {
      stopAllAudio();
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "camera") return;
    const text = cameraTarget === "prescription" ? t("alignRxHint") : t("alignPackHint");
    const cacheKey = `${locale}::${text}`;
    const epoch = playbackEpochRef.current;
    let cancelled = false;
    const playPrompt = async () => {
      const cached = ttsCacheRef.current.get(cacheKey);
      if (cached) {
        if (!cancelled && epoch === playbackEpochRef.current && phaseRef.current === "camera") {
          mediaPlayer.playBase64(cached, "normal");
        }
        return;
      }
      try {
        const res = await apiClient.speakText(text, locale);
        if (cancelled || epoch !== playbackEpochRef.current || phaseRef.current !== "camera") return;
        if (res.audioBase64) {
          ttsCacheRef.current.set(cacheKey, res.audioBase64);
          mediaPlayer.playBase64(res.audioBase64, "normal");
        } else {
          mediaPlayer.speakFallback(text, locale, "normal");
        }
      } catch {
        if (!cancelled && epoch === playbackEpochRef.current && phaseRef.current === "camera") {
          mediaPlayer.speakFallback(text, locale, "normal");
        }
      }
    };
    void playPrompt();
    return () => {
      cancelled = true;
      mediaPlayer.stop();
    };
  }, [phase, cameraTarget, locale]);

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
      let skinPixels = 0;
      for (let i = 0; i < total; i++) {
        const p = i * 4;
        const r = pixels[p]!;
        const g = pixels[p + 1]!;
        const b = pixels[p + 2]!;
        luma[i] = (r * 3 + g * 6 + b) / 10;
        if (
          r > 95 &&
          g > 40 &&
          b > 20 &&
          r > g &&
          r > b &&
          Math.abs(r - g) > 15 &&
          Math.max(r, g, b) - Math.min(r, g, b) > 15
        ) {
          skinPixels += 1;
        }
      }
      const skinRatio = skinPixels / total;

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

      const hasDetail = avgEdge > 14 && (cameraTarget !== "pack" || skinRatio < 0.32);
      const isSteady = avgDiff < 12;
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
    scanMode?: "pack" | "prescription";
    sampleId?: string;
    imageUri?: string;
    imageDataUrl?: string;
  }) => {
    mediaPlayer.unlock();
    setBusy(true);
    setError(null);
    setCameraError(null);
    setSamplesOpen(false);
    cameraController.stop();
    try {
      const scanMode = params.source === "sample" ? undefined : (params.scanMode ?? cameraTarget);
      const scan = await apiClient.createScan({
        source: params.source,
        scanMode,
        sampleId: params.sampleId,
        imageDataUrl: params.imageDataUrl,
        consentAccepted: true,
        locale,
      });
      setLastScanMode(
        scanMode ?? (params.sampleId === "sample_handwritten_rx" ? "prescription" : "pack")
      );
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

  const submitPrescriptionDataUrl = async (dataUrl: string) => {
    if (!activeScan) return;
    setBusy(true);
    setError(null);
    setCameraError(null);
    cameraController.stop();
    try {
      const updated = await apiClient.attachPrescription(activeScan.scanId, {
        revision: activeScan.revision,
        prescriptionDataUrl: dataUrl,
      });
      setCameraTarget("pack");
      setActiveScan(updated);
      setPhase("scan");
      void playScanAudio(updated);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not read prescription.";
      if (phase === "camera") setCameraError(msg);
      else setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = async () => {
    const picked = await pickImageFile(cameraTarget === "prescription" || phase === "home");
    if (!picked) return;
    if (await isDataUrlBlurry(picked.dataUrl)) {
      const msg = "Photo is too blurry. Please upload a clearer photo.";
      if (phase === "camera") setCameraError(msg);
      else setError(msg);
      return;
    }
    const finalDataUrl =
      cameraTarget === "prescription"
        ? await autoCropDocumentDataUrl(picked.dataUrl)
        : picked.dataUrl;
    if (cameraTarget === "prescription" && activeScan) {
      await submitPrescriptionDataUrl(finalDataUrl);
      return;
    }
    await startScan({
      source: "upload",
      scanMode: cameraTarget,
      imageUri: picked.previewUrl,
      imageDataUrl: finalDataUrl,
    });
  };

  const handleCapture = async () => {
    if (!videoRef.current) return;
    const isDoc = cameraTarget === "prescription";
    const maxDim = isDoc ? 1440 : 860;
    const frame = cameraController.capture(videoRef.current, guideBoxRef.current, maxDim, isDoc);
    if (!frame) {
      setCameraError("Hold steady or upload a photo instead.");
      return;
    }
    if (frame.isBlurry) {
      setCameraError("Photo is too blurry. Hold steady in good light and try again.");
      return;
    }
    if (cameraTarget === "prescription" && activeScan) {
      await submitPrescriptionDataUrl(frame.dataUrl);
      return;
    }
    await startScan({
      source: "camera",
      scanMode: cameraTarget,
      imageUri: frame.previewUrl,
      imageDataUrl: frame.dataUrl,
    });
  };
  handleCaptureRef.current = handleCapture;

  const playScanAudio = async (
    scan: ScanStateResponse,
    speed: "normal" | "slower" = "normal"
  ) => {
    const epoch = playbackEpochRef.current;
    const section =
      scan.status === "unresolved" ||
      scan.status === "needs_clarification" ||
      scan.status === "needs_prescription"
        ? "help"
        : scan.personalPrescription?.verificationState === "simulated_verified"
          ? "personal_prescription"
          : "product";
    try {
      const cacheKey = `${scan.scanId}::${scan.revision}::${locale}::${speed}::${section}`;
      let res = playbackCacheRef.current.get(cacheKey);
      if (!res) {
        res = await apiClient.requestPlayback(scan.scanId, {
          scanId: scan.scanId,
          locale,
          speed,
          section,
          confirmedPrivatePlayback: section === "personal_prescription",
        });
        if (res.allowed && res.textToSpeak) {
          playbackCacheRef.current.set(cacheKey, res);
        }
      }
      if (epoch !== playbackEpochRef.current || phaseRef.current !== "scan") {
        return;
      }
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
    mediaPlayer.unlock();
    if (answerValue === "rescan_back") {
      stopAllAudio();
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
    const picked = await pickImageFile(true);
    if (!picked) return;
    const cropped = await autoCropDocumentDataUrl(picked.dataUrl);
    await submitPrescriptionDataUrl(cropped);
  };

  const handleDeclinePrescription = async () => {
    if (!activeScan) return;
    mediaPlayer.unlock();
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

  const finishVoiceRecording = async () => {
    if (!activeScan || voiceStoppingRef.current) return;
    if (!activeScan.question && activeScan.status !== "needs_prescription") return;
    voiceStoppingRef.current = true;
    setIsRecording(false);
    setBusy(true);
    try {
      const audioBase64 = await voiceRecorder.stop();
      const questionId = activeScan.question?.id ?? "rx_voice";
      const stt = await apiClient.transcribeVoice(activeScan.scanId, {
        questionId,
        revision: activeScan.revision,
        locale,
        audioBase64,
      });
      setVoiceTranscript(stt.transcript);
      if (stt.transcript.trim()) {
        let targetScan = activeScan;
        if (activeScan.status === "needs_prescription" && !activeScan.question) {
          targetScan = await apiClient.attachPrescription(activeScan.scanId, {
            revision: activeScan.revision,
            declined: true,
          });
        }
        if (targetScan.question) {
          const updated = await apiClient.submitAnswer(targetScan.scanId, {
            questionId: targetScan.question.id,
            revision: targetScan.revision,
            answerValue: stt.transcript.trim(),
            cantTell: false,
          });
          setActiveScan(updated);
          void playScanAudio(updated);
        } else {
          setActiveScan(targetScan);
          void playScanAudio(targetScan);
        }
      } else {
        setError("Could not hear clearly. Please speak again or choose an option.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voice transcription failed.");
    } finally {
      voiceStoppingRef.current = false;
      setBusy(false);
    }
  };

  const toggleVoiceAnswer = async () => {
    if (!activeScan) return;
    if (!activeScan.question && activeScan.status !== "needs_prescription") return;
    mediaPlayer.unlock();
    setError(null);
    if (!isRecording) {
      try {
        mediaPlayer.stop();
        setIsSpeaking(false);
        setVoiceTranscript(null);
        voiceStoppingRef.current = false;
        await voiceRecorder.start(() => {
          void finishVoiceRecording();
        });
        setIsRecording(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Microphone unavailable.");
      }
      return;
    }

    await finishVoiceRecording();
  };

  const toggleSpeak = async (speed: "normal" | "slower" = "normal") => {
    if (!activeScan) return;
    if (isSpeaking && speed === "normal") {
      stopAllAudio();
      return;
    }
    setError(null);
    await playScanAudio(activeScan, speed);
  };

  const restartToHome = async () => {
    stopAllAudio();
    cameraController.stop();
    if (activeScan?.scanId) {
      try {
        await apiClient.revokeSession(activeScan.scanId);
      } catch {
        // ignore cleanup network errors
      }
    }
    setActiveScan(null);
    setPreviewImageUri(null);
    playbackCacheRef.current.clear();
    setCameraTarget("pack");
    setError(null);
    setPhase("home");
  };

  const sampleOptions = [
    { id: "sample_clear_otc", title: t("sampleClearOtc") },
    { id: "sample_lookalike_conflict", title: t("sampleLookalike") },
    { id: "sample_handwritten_rx", title: t("sampleHandwrittenRx") },
    { id: "sample_retired_label", title: t("sampleRetired") },
  ];

  const loaderMode = phase === "camera" ? cameraTarget : lastScanMode;

  const busyLoaderOverlay = busy ? (
    <div className="busy-loader-overlay" role="status" aria-live="polite">
      <MedicineMagnifierLoader mode={loaderMode} />
      <div className="captured-pill">
        {previewImageUri ? (
          <img src={previewImageUri} alt="" className="captured-thumb-img" />
        ) : (
          <div className="captured-thumb-fallback" aria-hidden="true">
            {loaderMode === "prescription" ? (
              <FileText size={18} strokeWidth={2.2} />
            ) : (
              <Pill size={18} strokeWidth={2.2} />
            )}
          </div>
        )}
        <span className="captured-meta">{t("loaderText")}</span>
      </div>
    </div>
  ) : null;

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
        {cameraTarget === "prescription" && !cameraError ? (
          <>
            <div className="doc-full-scan-beam" aria-hidden="true" />
            <div className="doc-corners" aria-hidden="true">
              <span className="doc-corner doc-corner--tl" />
              <span className="doc-corner doc-corner--tr" />
              <span className="doc-corner doc-corner--bl" />
              <span className="doc-corner doc-corner--br" />
            </div>
          </>
        ) : null}
        <div className="camera-overlay">
          <div className="camera-top-wrap">
            {!activeScan ? (
              <div className="camera-mode-switch" role="tablist" aria-label="Scanner mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={cameraTarget === "pack"}
                  className={`camera-mode-pill ${cameraTarget === "pack" ? "camera-mode-pill--active" : ""}`}
                  onClick={() => {
                    mediaPlayer.unlock();
                    setCameraTarget("pack");
                  }}
                >
                  {t("medicineCardLabel")}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={cameraTarget === "prescription"}
                  className={`camera-mode-pill ${cameraTarget === "prescription" ? "camera-mode-pill--active" : ""}`}
                  onClick={() => {
                    mediaPlayer.unlock();
                    setCameraTarget("prescription");
                  }}
                >
                  {t("uploadPrescription")}
                </button>
              </div>
            ) : null}
          </div>

          <div className="center-col" style={{ flex: 1, justifyContent: "center" }}>
            {cameraTarget === "pack" ? (
              <div
                ref={guideBoxRef}
                className={`focus-zone ${packReady || busy ? "focus-zone--ready" : ""}`}
              >
                {!cameraError ? <div className="scan-beam" /> : null}
              </div>
            ) : null}
          </div>

          <div className="camera-bottom-wrap">
            {cameraError ? (
              <p style={{ color: "#ffffff", fontSize: 15, fontWeight: 600, textAlign: "center" }}>
                {cameraError}
              </p>
            ) : null}

            <div className="bottom-bar bottom-bar--trio">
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
                disabled={busy}
                onClick={handleCapture}
              >
                <Camera size={19} strokeWidth={2.2} />
                <span>{busy ? t("packSteadyHint") : t("capturePack")}</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                disabled={busy}
                onClick={handleUpload}
              >
                {cameraTarget === "prescription" ? (
                  <FileText size={19} strokeWidth={2.2} />
                ) : (
                  <ImageIcon size={19} strokeWidth={2.2} />
                )}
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
              {cameraTarget === "prescription" ? (
                <FileText size={20} strokeWidth={2.2} />
              ) : (
                <ImageIcon size={20} strokeWidth={2.2} />
              )}
            </button>
          </div>
          </div>
        </div>
        {busyLoaderOverlay}
      </div>
    );
  }

  if (phase === "scan" && activeScan) {
    return (
      <div className="sage-mesh">
        <div className="page-shell page-shell--with-dock">
          <div className={`top-bar top-bar--sticky ${headerHidden ? "top-bar--hidden" : ""}`}>
            <span className="wordmark">OhoMed</span>
            <LanguagePill locale={locale} onChange={setLocale} title={t("chooseLanguageTitle")} />
          </div>

          <div className="center-col scan-hero">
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
                  <span className="user-speaking-ring user-speaking-ring--outer" />
                </>
              ) : isSpeaking ? (
                <>
                  <span className="speaking-ring" />
                  <span className="speaking-ring speaking-ring--delay" />
                  <span className="speaking-ring speaking-ring--outer" />
                </>
              ) : (
                <span className="speaking-ambient-idle" />
              )}
              <div
                className={`orb-inner ${isRecording ? "orb-inner--recording" : isSpeaking ? "orb-inner--active" : ""}`}
                style={{ width: 128, height: 128, borderRadius: 64, position: "relative", zIndex: 1 }}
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
                  <Mic size={40} color="var(--primary)" strokeWidth={2} />
                ) : (
                  <AudioLines size={44} color="var(--text-primary)" strokeWidth={2} />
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
                        : activeScan.product?.productId === "scanned-prescription" ||
                            lastScanMode === "prescription"
                          ? t("uploadPrescription")
                          : t("verifiedResult")}
            </span>

            {previewImageUri && activeScan.status !== "identified" ? (
              <img
                src={previewImageUri}
                alt="Pack preview"
                style={{
                  width: "100%",
                  maxWidth: 260,
                  height: 108,
                  objectFit: "contain",
                  borderRadius: 16,
                  background: "var(--surface-muted)",
                  padding: 4,
                }}
              />
            ) : null}

            <h1 className="headline" style={{ fontSize: 28 }}>
              {activeScan.status === "needs_prescription"
                ? t("partialStripTitle")
                : activeScan.status === "needs_clarification"
                  ? t("lookAtPack")
                  : activeScan.status === "unresolved"
                    ? t("cannotConfirm")
                    : activeScan.product?.productId === "scanned-prescription" ||
                        lastScanMode === "prescription"
                      ? t("yourPrescription")
                      : t("hereIsWhatIFound")}
            </h1>

            {activeScan.status === "unresolved" && activeScan.uncertainty ? (
              <div style={{ marginTop: 6, width: "100%", display: "flex", justifyContent: "center" }}>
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
                ) : (
                  <button
                    type="button"
                    className="btn-soft"
                    style={{ maxWidth: 240 }}
                    onClick={() => {
                      mediaPlayer.stop();
                      setIsSpeaking(false);
                      setCameraTarget(lastScanMode);
                      setPhase("camera");
                    }}
                  >
                    {lastScanMode === "prescription" ? (
                      <FileText size={19} strokeWidth={2.2} />
                    ) : (
                      <Pill size={19} strokeWidth={2.2} />
                    )}
                    <span>
                      {lastScanMode === "prescription"
                        ? t("rescanPrescription")
                        : t("rescanMedicine")}
                    </span>
                  </button>
                )}
              </div>
            ) : null}

            {activeScan.status === "needs_prescription" ? (
              <div className="center-col" style={{ gap: 8, marginTop: 6, width: "100%" }}>
                <button
                  type="button"
                  className="btn-soft"
                  style={{ maxWidth: 260 }}
                  disabled={busy}
                  onClick={() => {
                    mediaPlayer.stop();
                    setIsSpeaking(false);
                    setCameraTarget("prescription");
                    setPhase("camera");
                  }}
                >
                  <ScanLine size={19} strokeWidth={2.2} />
                  <span>{t("scanMedicine")} · {t("uploadPrescription")}</span>
                </button>
                <button
                  type="button"
                  className="btn-amber-link"
                  disabled={busy}
                  onClick={handleUploadPrescription}
                >
                  {t("uploadPhoto")}
                </button>
              </div>
            ) : null}

            {activeScan.status === "needs_clarification" && activeScan.question ? (
              <div className="center-col" style={{ gap: 8, marginTop: 6, width: "100%" }}>
                {voiceTranscript ? (
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", textAlign: "center" }}>
                    {t("youSaid")}: "{voiceTranscript}"
                  </p>
                ) : null}
                {activeScan.question.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="choice-pill"
                    disabled={busy}
                    onClick={() => submitAnswer(opt.value, false)}
                  >
                    <span
                      className="choice-pack-thumb"
                      style={{ background: opt.packColor ?? "#eaf4ee" }}
                      aria-hidden="true"
                    >
                      <Pill size={18} color="var(--primary)" strokeWidth={2.2} />
                    </span>
                    <span>{opt.label}</span>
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
          </div>

          {activeScan.status === "identified" &&
          activeScan.product &&
          (activeScan.product.productId === "scanned-prescription" ||
            lastScanMode === "prescription") ? (
            <div className={`card med-card rx-card ${isSpeaking ? "med-card--speaking" : ""}`}>
              <div className="med-card__header">
                <div>
                  <h2 className="med-card__title">{t("yourPrescription")}</h2>
                  <p className="med-card__use">{t("prescribedMedicines")}</p>
                </div>
                <span className="med-card__badge rx-card__badge">Rx</span>
              </div>

              <div className="divider" />

              <div className="med-card__rows">
                {activeScan.product.productId !== "scanned-prescription" ? (
                  <div className="med-row">
                    <span className="med-row__key">{t("medicineCardLabel")}</span>
                    <span className="med-row__val">{activeScan.product.brandName}</span>
                  </div>
                ) : null}
                <div className="med-row">
                  <span className="med-row__key">{t("directions")}</span>
                  <span className="med-row__val">
                    {activeScan.personalPrescription?.dose ??
                      activeScan.product.genericIngredients.map((i) => i.name).join(", ")}
                  </span>
                </div>
              </div>

              <div className="rx-card__actions">
                <button
                  type="button"
                  className="btn-soft"
                  onClick={() => {
                    mediaPlayer.stop();
                    setIsSpeaking(false);
                    setCameraTarget("pack");
                    setPhase("camera");
                  }}
                >
                  <Pill size={18} strokeWidth={2.2} />
                  <span>{t("medicineCardLabel")} · {t("scanMedicine")}</span>
                </button>
                <button
                  type="button"
                  className="btn-amber-link"
                  onClick={() => {
                    mediaPlayer.stop();
                    setIsSpeaking(false);
                    setCameraTarget("prescription");
                    setPhase("camera");
                  }}
                >
                  {t("rescanPrescription")}
                </button>
              </div>
            </div>
          ) : activeScan.status === "identified" && activeScan.product ? (
            <div className={`card med-card ${isSpeaking ? "med-card--speaking" : ""}`}>
              <div className="med-card__header">
                <div>
                  <h2 className="med-card__title">{activeScan.product.brandName}</h2>
                  {activeScan.learn?.commonUses?.[0] ? (
                    <p className="med-card__use">{activeScan.learn.commonUses[0]}</p>
                  ) : null}
                </div>
                <span className="med-card__badge">{activeScan.product.formulation}</span>
              </div>

              <div className="divider" />

              <div className="med-card__rows">
                <div className="med-row">
                  <span className="med-row__key">{t("ingredient")}</span>
                  <span className="med-row__val">
                    {activeScan.product.genericIngredients
                      .map((i) => `${i.name} ${i.strength}`)
                      .join(", ")}
                  </span>
                </div>

                {activeScan.personalPrescription?.verificationState === "simulated_verified" &&
                activeScan.personalPrescription.dose ? (
                  <div className="med-row">
                    <span className="med-row__key">{t("directions")}</span>
                    <span className="med-row__val">{activeScan.personalPrescription.dose}</span>
                  </div>
                ) : activeScan.nonPrescription?.applicable ? (
                  <>
                    <div className="med-row">
                      <span className="med-row__key">{t("directions")}</span>
                      <span className="med-row__val">{activeScan.nonPrescription.directions}</span>
                    </div>
                    {activeScan.nonPrescription.durationLimit ? (
                      <div className="med-row">
                        <span className="med-row__key">{t("limit")}</span>
                        <span className="med-row__val">
                          {activeScan.nonPrescription.durationLimit}
                        </span>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="med-row">
                    <span className="med-row__key">{t("directions")}</span>
                    <span className="med-row__val">{t("rxDirectionsValue")}</span>
                  </div>
                )}

                <div className="med-row">
                  <span className="med-row__key">{t("source")}</span>
                  <span className="med-row__val med-row__val--muted">
                    {activeScan.learn?.sourceReference ?? activeScan.product.sourceRevision}
                  </span>
                </div>
              </div>

              {activeScan.learn?.precautions?.[0] ? (
                <div className="med-card__note">
                  {activeScan.learn.precautions[0]}
                </div>
              ) : null}
            </div>
          ) : null}

          {error ? (
            <div className="center-col" style={{ gap: 8 }}>
              <p style={{ color: "var(--danger)", fontSize: 14, fontWeight: 600, textAlign: "center" }}>
                {error}
              </p>
              <button
                type="button"
                className="btn-soft"
                style={{ maxWidth: 160 }}
                onClick={() => {
                  setError(null);
                  setCameraTarget("pack");
                  setPhase("camera");
                }}
              >
                <RotateCcw size={16} strokeWidth={2.2} />
                <span>Retry</span>
              </button>
            </div>
          ) : null}

          <div className="bottom-dock">
            <div className="bottom-dock__inner">
              {activeScan.status === "needs_clarification" &&
              activeScan.question?.inputModes.includes("voice") ? (
                <div className="bottom-bar bottom-bar--split">
                  <button
                    type="button"
                    className="btn-neutral"
                    onClick={restartToHome}
                  >
                    <X size={18} strokeWidth={2.2} />
                    <span>{t("closeBtn")}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={busy}
                    onClick={toggleVoiceAnswer}
                  >
                    {isRecording ? <Square size={18} strokeWidth={2.2} /> : <Mic size={19} strokeWidth={2.2} />}
                    <span>{isRecording ? t("stopAndSendVoice") : t("tapToSpeak")}</span>
                  </button>
                </div>
              ) : activeScan.status === "needs_prescription" ? (
                <div className="bottom-bar bottom-bar--split">
                  <button
                    type="button"
                    className="btn-neutral"
                    onClick={restartToHome}
                  >
                    <X size={18} strokeWidth={2.2} />
                    <span>{t("closeBtn")}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={busy}
                    onClick={handleDeclinePrescription}
                  >
                    <Mic size={19} strokeWidth={2.2} />
                    <span>{t("noPrescriptionSpeak")}</span>
                  </button>
                </div>
              ) : (
                <div className="bottom-bar bottom-bar--trio">
                  <button
                    type="button"
                    className="btn-circle"
                    onClick={restartToHome}
                    aria-label="Close and start over"
                  >
                    <X size={20} strokeWidth={2.2} />
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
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
                </div>
              )}

              <p className="footer-note">{t("generalInfoFooter")}</p>
            </div>
          </div>
        </div>
        {busyLoaderOverlay}
      </div>
    );
  }

  return (
    <div className="sage-mesh">
      <div className="page-shell">
        <div className={`top-bar top-bar--sticky ${headerHidden ? "top-bar--hidden" : ""}`}>
          <span className="wordmark">OhoMed</span>
          <LanguagePill locale={locale} onChange={setLocale} title={t("chooseLanguageTitle")} />
        </div>

        <div className="home-hero-group">
          <div className="home-header--center">
            <h1 className="home-greeting">{t("homeHeadline")}</h1>
            {error ? (
              <p style={{ color: "var(--danger)", fontSize: 13, fontWeight: 600 }}>{error}</p>
            ) : null}
          </div>

          <div className="home-guide-stage" aria-hidden="true">
            <div className="home-story-card">
              {/* Step 1: Medicine strip being scanned */}
              <div className="story-scene story-scene--medicine">
                <svg className="story-art-svg" viewBox="0 0 160 148" fill="none">
                  <rect x="42" y="16" width="76" height="116" rx="16" fill="#FFFFFF" stroke="#1B6544" strokeWidth="2.4" />
                  <circle cx="66" cy="44" r="8" fill="#E3F2EA" stroke="#1B6544" strokeWidth="1.8" />
                  <circle cx="94" cy="44" r="8" fill="#E3F2EA" stroke="#1B6544" strokeWidth="1.8" />
                  <circle cx="66" cy="74" r="8" fill="#E3F2EA" stroke="#1B6544" strokeWidth="1.8" />
                  <circle cx="94" cy="74" r="8" fill="#E3F2EA" stroke="#1B6544" strokeWidth="1.8" />
                  <circle cx="66" cy="104" r="8" fill="#E3F2EA" stroke="#1B6544" strokeWidth="1.8" />
                  <circle cx="94" cy="104" r="8" fill="#E3F2EA" stroke="#1B6544" strokeWidth="1.8" />
                  <g className="story-scan-line">
                    <line x1="28" y1="30" x2="132" y2="30" stroke="#1B6544" strokeWidth="3" strokeLinecap="round" />
                    <rect x="28" y="20" width="104" height="10" fill="#1B6544" fillOpacity="0.14" />
                  </g>
                </svg>
                <p className="story-step-label">{t("storyStepMedicine")}</p>
              </div>

              {/* Step 2: Prescription document being scanned */}
              <div className="story-scene story-scene--doc">
                <svg className="story-art-svg" viewBox="0 0 160 148" fill="none">
                  <rect x="38" y="14" width="84" height="120" rx="14" fill="#FAF3E8" stroke="#9A6220" strokeWidth="2.4" />
                  <line x1="56" y1="42" x2="104" y2="42" stroke="#9A6220" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
                  <line x1="56" y1="62" x2="98" y2="62" stroke="#9A6220" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
                  <line x1="56" y1="82" x2="102" y2="82" stroke="#9A6220" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
                  <line x1="56" y1="102" x2="88" y2="102" stroke="#9A6220" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
                  <g className="story-scan-line">
                    <line x1="26" y1="30" x2="134" y2="30" stroke="#9A6220" strokeWidth="3" strokeLinecap="round" />
                    <rect x="26" y="20" width="108" height="10" fill="#9A6220" fillOpacity="0.14" />
                  </g>
                </svg>
                <p className="story-step-label">{t("storyStepPrescription")}</p>
              </div>

              {/* Step 3: Real Oho speaking waveform result */}
              <div className="story-scene story-scene--voice">
                <div className="story-voice-orb">
                  <span className="story-bar" />
                  <span className="story-bar" />
                  <span className="story-bar" />
                  <span className="story-bar" />
                  <span className="story-bar" />
                </div>
                <p className="story-step-label">{t("storyStepListen")}</p>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="action-card">
            <div className="home-scan-grid">
              <button
                type="button"
                className="home-mini-card home-mini-card--medicine"
                disabled={busy}
                onClick={() => {
                  mediaPlayer.unlock();
                  setCameraTarget("pack");
                  setPhase("camera");
                }}
              >
                <Pill size={22} strokeWidth={2.2} />
                <span>{t("medicineCardLabel")}</span>
              </button>
              <button
                type="button"
                className="home-mini-card home-mini-card--prescription"
                disabled={busy}
                onClick={() => {
                  mediaPlayer.unlock();
                  setCameraTarget("prescription");
                  setPhase("camera");
                }}
              >
                <FileText size={22} strokeWidth={2.2} />
                <span>{t("uploadPrescription")}</span>
              </button>
            </div>
            <button
              type="button"
              className="btn-amber-link"
              disabled={busy}
              onClick={handleUpload}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}
            >
              <ImageIcon size={17} strokeWidth={2.2} />
              <span>{t("uploadPhoto")}</span>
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
      {busyLoaderOverlay}
    </div>
  );
}
