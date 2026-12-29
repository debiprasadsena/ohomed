import { scanSwitch, switchPhoto, type SwitchPhoto } from "./components/scanSwitch";
import { languageText } from "./components/LanguagePreview";
import { Home } from "./components/Home";
import { recovery, retryStep, type Recovery } from "./components/scanRecovery";
import { SubjectFeedback } from "./components/SubjectFeedback";
import { ScanIndicator, ScanProgress, ScanRetry } from "./components/ScanFeedback";
import { guidanceLabel, scanLabels } from "./components/scanLabels";
import { MedicineResult } from "./components/MedicineResult";
import { detectGtin } from "./lib/barcode";
import { mark, trial } from "./lib/trial";
import { createPortraitCheck, hasGlare, hasWrittenPage, printRegion } from "./lib/quality";
import { ScanGuidance, confirmCapture, type Cue } from "./lib/scanGuidance";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, AudioLines, Camera, Check, FileText, Image as ImageIcon, Mic, Pill, RotateCcw, ScanLine, Square, Upload, Volume2, VolumeX, X } from "lucide-react";
import { noMoreViews, stripText, prescriptionHeading, type ScanTarget, guidance, UI_TRANSLATIONS, type LocaleCode, type ScanStateResponse, type VoiceTopic } from "@ohomed/contracts";
import { AnimatedSymbol } from "./components/AnimatedSymbol";
import { MedicineMagnifierLoader } from "./components/MedicineMagnifierLoader";
import { LanguagePill } from "./components/LanguagePill";
import { LanguageWheelPicker } from "./components/LanguageWheelPicker";
import { apiClient } from "./lib/api";
import { autoCropDocumentDataUrl, cameraController, prepareUpload, mediaPlayer, pickImageFile, voiceRecorder } from "./lib/media";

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

const SCAN_GUIDANCE_KEY = "ohomed_scan_guidance";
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

const SAMPLE_STRENGTHS: Record<string, string> = {
  sample_clear_otc: "500 mg",
  sample_lookalike_conflict: "850 mg",
};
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

const introDuration = 2050;

export function App() {
  const savedOnBoot = useRef<LocaleCode | null>(getSavedLocale());
  const [locale, setLocaleState] = useState<LocaleCode>(() => savedOnBoot.current ?? "en");
  const [ui, setUi] = useState<Record<string, string>>(() =>
    readCachedUi(savedOnBoot.current ?? "en")
  );
  const [phase, setPhase] = useState<"loading" | "onboarding" | "home" | "camera" | "scan">("loading");

  const [activeScan, setActiveScan] = useState<ScanStateResponse | null>(null);
  const [isSampleScan, setIsSampleScan] = useState(false);
  const [previewImageUri, setPreviewImageUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(!document.hidden);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [captureHint, setCaptureHint] = useState<string | null>(null);
  const [packReady, setPackReady] = useState(false);
  const [cameraTarget, setCameraTarget] = useState<"pack" | "prescription">("pack");
  const [lastScanMode, setLastScanMode] = useState<"pack" | "prescription">("pack");
  const [headerHidden, setHeaderHidden] = useState(false);

  const usesVoiceResult = (scan: ScanStateResponse, mode?: string, photo?: string | null, sample = false) =>
    scan.status === "identified" && scan.product &&
    (scan.documentText || (mode === "pack" && photo) || sample) &&
    scan.personalPrescription?.verificationState !== "simulated_verified";
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const guideBoxRef = useRef<HTMLDivElement | null>(null);
  const handleCaptureRef = useRef<(frame: ReturnType<typeof cameraController.capture>, automaticFrame: Uint8Array) => Promise<void>>(async () => {});
  const voiceStoppingRef = useRef(false);
  const activeLocaleRef = useRef<LocaleCode>(savedOnBoot.current ?? "en");
  const localeTimerRef = useRef<number | null>(null);
  const [audioError, setAudioError] = useState(false);
  const scanGeneration = useRef(0);
  const scanPending = useRef(false);
  const scanRequest = useRef<AbortController | null>(null);
  const [scanModePending, setScanModePending] = useState<"pack" | "prescription" | null>(null);
  const [picking, setPicking] = useState(false);
  const labels = scanLabels[locale];
  const [scanVoice,setScanVoice] = useState(() => {
    try { return localStorage.getItem(SCAN_GUIDANCE_KEY) !== "off"; }
    catch { return true; }
  });
  function toggleScanVoice() {
    if (scanVoice) mediaPlayer.stop();
    else mediaPlayer.unlock();
    setScanVoice(!scanVoice);
    try { localStorage.setItem(SCAN_GUIDANCE_KEY, scanVoice ? "off" : "on"); }
    catch { /* Keep the choice for this session if storage is disabled. */ }
  }
  const [issue,setIssue] = useState<Recovery>();
  const [success,setSuccess] = useState(false);
  const [uploadStill,setUploadStill] = useState(false);
  const [noDetail,setNoDetail] = useState(false);
  const [wrongCamera,setWrongCamera] = useState(false);
  const showMissing = wrongCamera || noDetail;
  const failures = useRef(0);
  const lastBlur = useRef(0);
  const rejectedFrame = useRef<Uint8Array | null>(null);
  const words = recovery[locale];
  const steadyHint = cameraTarget==="prescription" ? scanSwitch[locale].steady : guidance[locale].steady;
  const frozen = busy || !!issue;

  function clearRejection() {
    rejectedFrame.current = null;
    lastBlur.current=0;
    setWrongCamera(false);
    setNoDetail(false);
    setIssue(undefined);
    setSuccess(false);
    setUploadStill(false);
  }

  function recover(target:ScanTarget, reason:NonNullable<ScanStateResponse["uncertainty"]>, automaticFrame?:Uint8Array, photo?:SwitchPhoto) {
    const reading = reason.readingIssue;
    const unreadable = reading==="text" || reading==="handwriting";
    const finalPack = target==="pack" && !["wrong_subject","unclear_subject"].includes(reason.reasonCode);
    setCameraTarget(target);
    setPackReady(false);
    setCaptureHint(null);
    setNoDetail(false);
    if (reason.detectedSubject && reason.detectedSubject!==target) {
      setIssue({title:reason.explanation, switchTo:reason.detectedSubject, photo, speak:true,
        advice:photo ? scanSwitch[locale][reason.detectedSubject].advice : reason.nextUsefulAction});
      return;
    }
    const step = retryStep(++failures.current);
    if (automaticFrame && step==="guide" && target==="prescription" && reading && !reason.detectedSubject) {
      rejectedFrame.current=automaticFrame;
      setCaptureHint(unreadable ? words[reading] : UI_TRANSLATIONS[locale].alignRxHint!);
      return;
    }
    if (automaticFrame && step==="guide" && reason.reasonCode==="unclear_subject" && !unreadable) {
      rejectedFrame.current=automaticFrame;
      setWrongCamera(true);
      return;
    }
    const stop = step==="stop" && !reason.detectedSubject && !finalPack;
    setIssue({
      title:stop ? words.limit : unreadable ? words[reading] : reading==="framing" ? UI_TRANSLATIONS[locale].alignRxHint! : reason.heading || reason.explanation,
      advice:reason.detectedSubject ? undefined : unreadable || stop ? UI_TRANSLATIONS[locale].checkPharmacist :
        step==="alternative" && !finalPack ? words.alternative :
        reading==="framing" ? undefined : reason.heading ? [reason.explanation,reason.nextUsefulAction].join(" ") : reason.nextUsefulAction,
      pharmacist:stop || unreadable || reason.offerPharmacistHelp,
      offerUpload:!reason.detectedSubject && (target==="prescription" || (step==="alternative" && !finalPack && !unreadable)),
      resetPack:finalPack,
      speak:step==="guide" || stop || finalPack || !!reason.detectedSubject,
    });
  }

  async function confirmResult(generation:number) {
    if (phase==="camera" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSuccess(true);
      await new Promise(resolve=>window.setTimeout(resolve,360));
    }
    return generation===scanGeneration.current;
  }

  const lastFrame = useRef<Uint8Array | null>(null);
  const followUp = activeScan?.question?.id.startsWith("pack-") ? activeScan : undefined;
  const targeted = followUp?.question?.id === "pack-name" || followUp?.question?.id === "pack-composition";
  const cameraPrompt = captureHint===words.light ? "light" : showMissing ? "unclear"
    : captureHint === guidance[locale].glare ? "glare"
    : captureHint === steadyHint ? "steady"
    : captureHint === guidance[locale].closer ? "closer"
    : followUp?.question?.id === "pack-flip" ? "flip"
    : followUp ? "closer" : cameraTarget==="prescription" ? "alignRxHint" : "alignPackHint";
  const coach = useMemo(() => new ScanGuidance(), [phase, cameraTarget, locale]);
  const isIntro = cameraPrompt === "alignPackHint" || cameraPrompt === "alignRxHint";
  const isFollowUp = followUp && !captureHint && !showMissing;
  const cue: Cue = {
    id: isFollowUp ? `view-${followUp.question?.id}` : cameraPrompt,
    kind: isIntro ? "intro" : isFollowUp ? "followUp" : "correction",
    play: () => cameraPrompt==="light" ? mediaPlayer.play(signal=>apiClient.prompt(words.light,locale,signal))
      : cameraPrompt==="steady" && cameraTarget==="prescription" ? mediaPlayer.play(async signal=>{
          try { return await apiClient.prompt(steadyHint,locale,signal); }
          catch { signal.throwIfAborted(); return fetch(`/prompts/${locale}-alignRxHint.mp3`,{signal}); }
        })
      : showMissing ? mediaPlayer.play(`/prompts/${locale}-${cameraTarget==="pack"?"alignPackHint":"alignRxHint"}.mp3`)
      : isFollowUp && targeted ? mediaPlayer.play(signal => apiClient.streamPlayback({
          scanId: followUp.scanId, revision: followUp.revision, locale, speed: "normal", section: "help",
        }, signal))
      : mediaPlayer.play(`/prompts/${locale}-${cameraPrompt}.mp3`),
  };
  const playbackEpochRef = useRef(0);

  const stopAllAudio = () => {
    playbackEpochRef.current += 1;
    mediaPlayer.stop();
    setIsSpeaking(false);
  };

  const askLabel: Record<LocaleCode,string> = {
    en:"Ask about this medicine",hi:"इस दवा के बारे में पूछें",or:"ଏହି ଔଷଧ ବିଷୟରେ ପଚାରନ୍ତୁ",
    ml:"ഈ മരുന്നിനെക്കുറിച്ച് ചോദിക്കൂ",kn:"ಈ ಔಷಧದ ಬಗ್ಗೆ ಕೇಳಿ",te:"ఈ మందు గురించి అడగండి",
    ta:"இந்த மருந்து பற்றிக் கேளுங்கள்",mr:"या औषधाबद्दल विचारा",bn:"এই ওষুধ সম্পর্কে জিজ্ঞাসা করুন",
    gu:"આ દવા વિશે પૂછો",pa:"ਇਸ ਦਵਾਈ ਬਾਰੇ ਪੁੱਛੋ",
  };
  const t = (key: keyof typeof DEFAULT_STRINGS) => ui[key] ?? DEFAULT_STRINGS[key];

  const getTimeGreetingKey = (): "goodMorning" | "goodAfternoon" | "goodEvening" => {
    const hour = new Date().getHours();
    if (hour < 12) return "goodMorning";
    if (hour < 17) return "goodAfternoon";
    return "goodEvening";
  };

  const loadLocaleFromServer = async (next: LocaleCode, currentScanId?: string) => {
    if (currentScanId) {
      void apiClient.getScan(currentScanId, next).then(localized => {
        if (activeLocaleRef.current !== next) return;
        setActiveScan(current => current?.scanId === currentScanId && current.revision === localized.revision ? localized : current);
      }).catch(() => { /* Keep the last available result when offline. */ });
    }
    try {
      const res = await apiClient.getUiStrings(next);
      const merged = writeCachedUi(next, res.strings);
      if (activeLocaleRef.current === next) setUi(merged);
    } catch { /* Keep bundled translations. */ }
  };

  const setLocale = (next: LocaleCode) => {
    stopAllAudio();
    voiceRecorder.cancel();
    setIsRecording(false);
    setVoiceTranscript(null);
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
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : introDuration);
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
      setVisible(!document.hidden);
      if (document.visibilityState === "hidden") {
        stopAllAudio();
        voiceRecorder.cancel();
        setIsRecording(false);
        cameraController.stop();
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
    if (phase !== "home" || !scanVoice) return;
    for (const id of ["alignPackHint", "alignRxHint", "glare", "steady", "closer", "flip"]) {
      void fetch(`/prompts/${locale}-${id}.mp3`, {cache:"force-cache"}).catch(() => {});
    }
  }, [phase,locale,scanVoice]);

  useEffect(() => {
    return () => coach.observe();
  }, [coach]);

  useEffect(() => {
    const active = scanVoice && phase === "camera" && !frozen && visible && !picking &&
      !cameraError && !packReady;
    coach.observe(active ? cue : undefined);
  }, [coach, scanVoice, phase, cue.id, frozen, visible, picking, cameraError, packReady]);

  useEffect(() => {
    setCaptureHint(null);
    if (phase !== "camera" || !visible) {
      cameraController.stop();
      setPackReady(false);
      return;
    }
    setCameraError(null);
    setPackReady(false);
    if (!videoRef.current) return;
    let cancelled = false;
    const video = videoRef.current;
    cameraController.start(video).catch(err => {
      if (err?.name==="AbortError" && video.srcObject && video.paused) return;
      if (!cancelled) setCameraError("unavailable");
    });

    return () => {
      cancelled = true;
      cameraController.stop();
    };
  }, [phase, visible]);

  useEffect(()=>{
    const video=videoRef.current;
    if (phase!=="camera" || !visible || !video || !video.srcObject) return;
    if (frozen) video.pause();
    else if (video.paused) {
      let current=true;
      void video.play().catch(()=>{if(current) setCameraError("unavailable");});
      return ()=>{current=false;};
    }
  },[phase,visible,frozen]);

  useEffect(() => {
    if (phase !== "camera" || !visible || picking || frozen || cameraError) return;
    let cancelled = false;
    setPackReady(false);
    // Auto-capture when a medicine pack with clear printed detail is held steady in frame
    const probe = document.createElement("canvas");
    probe.width = 120;
    probe.height = 144;
    const ctx = probe.getContext("2d", { willReadFrequently: true });
    let prevLuma: Uint8Array | null = null;
    let steadyCount = 0;
    let emptyCount = 0;
    let warmup = 0;
    let capturing = false;
    let checkPortrait = createPortraitCheck();
    let detecting = false;
    let portrait = false;
    let glareCount = 0;
    let clearFrames = 0;
    const readyAfter = Date.now() + (followUp ? 3000 : 0);
    if (!followUp) lastFrame.current = null;
    let best: ReturnType<typeof cameraController.capture> = null;
    const compareFrames = import.meta.env.VITE_OHO_RX_BEST !== "0";
    let page: {score:number; canvas:HTMLCanvasElement; reference:Uint8Array} | undefined;

    const timer = window.setInterval(() => {
      if (cancelled || capturing || scanPending.current || !ctx || !videoRef.current) return;
      const v = videoRef.current;
      if (!v.videoWidth || !v.videoHeight || v.readyState < 2) return;
      warmup += 1;
      if (warmup < 2 || Date.now() < readyAfter) return;

      // Check glare and motion in the same area we actually send for OCR.
      const {sx,sy,sw,sh} = cameraController.region(v,cameraTarget === "pack" ? guideBoxRef.current : null);
      ctx.drawImage(v, sx, sy, sw, sh, 0, 0, probe.width, probe.height);

      if (checkPortrait && !detecting) {
        detecting = true;
        void checkPortrait(probe).then(found => {
          if (cancelled || scanPending.current) return;
          portrait = found;
        }).catch(() => {
          checkPortrait = undefined;
          portrait = false;
        }).finally(() => { detecting = false; });
      }
      const pixels = ctx.getImageData(0, 0, probe.width, probe.height).data;
      const total = probe.width * probe.height;
      const luminance = (rgba: Uint8ClampedArray) => {
        const luma = new Uint8Array(total);
        for (let i = 0; i < total; i++) {
          const p = i * 4;
          const r = rgba[p]!;
          const g = rgba[p + 1]!;
          const b = rgba[p + 2]!;
          luma[i] = (r * 3 + g * 6 + b) / 10;
        }
        return luma;
      };
      // Hints can resize the guide. Compare retries in fixed sensor coordinates
      // so a layout change cannot trigger another upload of the same scene.
      const reference = () => {
        ctx.drawImage(v, 0, 0, probe.width, probe.height);
        return luminance(ctx.getImageData(0, 0, probe.width, probe.height).data);
      };
      const luma = luminance(pixels);
      const region = printRegion(luma, probe.width, prevLuma);
      if (luma.reduce((sum,value)=>sum+value,0)/luma.length < 45 && !region.printed) {
        setCaptureHint(words.light);
        setNoDetail(false);
        setPackReady(false);
        page=undefined;
        best=null;
        steadyCount=0;
        return;
      }
      setCaptureHint(hint=>hint===words.light ? null : hint);
      if (rejectedFrame.current) {
        const current = reference();
        let delta = 0;
        for (let i = 0; i < total; i++) delta += Math.abs(current[i]! - rejectedFrame.current[i]!);
        if (delta / total < 18) {
          const change = printRegion(current,probe.width,rejectedFrame.current);
          if (!change.changed) return;
        }
        rejectedFrame.current = null;
        page = undefined;
        setWrongCamera(false);
        prevLuma = null;
        steadyCount = 0;
        best = null;
      }
      if (cameraTarget === "pack" && !region.printed && hasGlare(pixels, probe.width)) {
        setNoDetail(false);
        glareCount++;
        clearFrames = 0;
        if (glareCount === 2) setCaptureHint(guidance[locale].glare);
        best = null;
        steadyCount = 0;
        setPackReady(false);
        return;
      }
      glareCount = 0;
      if (++clearFrames === 3) setCaptureHint(hint => hint === guidance[locale].glare ? null : hint);
      // Do not spend a retry on the unchanged side while the user listens.
      if (lastFrame.current && followUp) {
        const current = reference();
        let delta = 0;
        for (let i = 0; i < total; i++) delta += Math.abs(current[i]! - lastFrame.current[i]!);
        if (delta / total < 12 && !printRegion(current, probe.width, lastFrame.current).changed) return;
        lastFrame.current = null;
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

      const documentMode = cameraTarget === "prescription";
      const hasDetail = documentMode ? hasWrittenPage(pixels, probe.width, portrait)
        : region.printed || (!portrait && warmup >= 4 && avgEdge > 6);
      const isSteady = documentMode ? avgDiff < 12 : avgDiff < 16 || region.stable;
      // Lack of detail is a framing hint only. A manual capture still goes
      // through the normal evidence checks, even on a low-contrast pack.
      emptyCount = !hasDetail && isSteady ? emptyCount + 1 : 0;
      // Keep the short local distance hint for an out-of-focus pack instead
      // of replacing it with a longer spoken rejection after a few frames.
      setNoDetail(!followUp && (portrait || documentMode) && emptyCount >= (portrait ? 5 : 12));
      if (cameraTarget === "pack" && clearFrames >= 3 && warmup >= 8) {
        if (!isSteady) setCaptureHint(steadyHint);
        else if (!hasDetail) setCaptureHint(followUp ? null : guidance[locale].closer);
      }
      if (documentMode && hasDetail && !isSteady) setCaptureHint(steadyHint);
      if (documentMode && trial) {
        if ((!hasDetail || !isSteady) && (steadyCount || warmup % 5 === 2)) {
          mark(hasDetail ? "rx-motion" : "rx-no-page");
        }
      }
      if (hasDetail && isSteady) {
        setCaptureHint(null);
        steadyCount += 1;
        setPackReady(true);
        if (documentMode && compareFrames) {
          const canvas = cameraController.snapshot(v, null, 1920);
          const score = canvas ? cameraController.writingScore(canvas) : 0;
          mark("rx-page", {sample:steadyCount,score});
          if (canvas && (!page || score >= page.score)) page = {score, canvas, reference:reference()};
        } else if (documentMode) {
          mark("rx-page", {sample:steadyCount});
        } else if (cameraTarget === "pack") {
          const candidate = cameraController.capture(v, guideBoxRef.current, followUp ? 1440 : 1080);
          if (candidate && (!best || candidate.sharpness > best.sharpness)) best = candidate;
        }
        if (steadyCount >= (documentMode ? 3 : 2)) {
          // A blurry frame should not permanently disable automatic capture.
          capturing = true;
          steadyCount = 0;
          const frame = page ? cameraController.encode(page.canvas,1920,true) : best;
          const captured = page?.reference ?? reference();
          page = undefined;
          if (frame && !frame.isBlurry) lastFrame.current = captured;
          best = null;
          void handleCaptureRef.current(frame, captured).finally(() => { capturing = false; });
        }
      } else {
        page = undefined;
        best = null;
        steadyCount = 0;
        setPackReady(false);
      }
    }, 360);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [phase, cameraTarget, locale, followUp?.revision, visible, picking, frozen, cameraError]);

  const startScan = async (params: {
    source: "camera" | "upload" | "sample";
    automaticFrame?: Uint8Array;
    switched?: boolean;
    scanMode?: "pack" | "prescription";
    sampleId?: string;
    imageUri?: string;
    imageDataUrl?: string;
  }) => {
    if (scanPending.current) return;
    setIsSampleScan(params.source==="sample");
    scanPending.current = true;
    const request = new AbortController();
    scanRequest.current = request;
    setScanModePending(params.scanMode ?? cameraTarget);
    const generation = ++scanGeneration.current;
    setVoiceTranscript(null);
    coach.observe();
    stopAllAudio();
    if (params.source === "sample") mediaPlayer.unlock();
    setIssue(undefined);
    setUploadStill(params.source==="upload");
    setBusy(true);
    setPreviewImageUri(params.imageUri ?? null);
    setAudioError(false);
    setError(null);
    setCaptureHint(null);
    if (phase !== "camera") cameraController.stop();
    try {
      const scanMode = params.scanMode ?? cameraTarget;
      const gtin = scanMode === "pack" && params.imageDataUrl
        ? await Promise.race([detectGtin(params.imageDataUrl),
            new Promise<undefined>(resolve => setTimeout(resolve, 120))]) : undefined;
      if (generation !== scanGeneration.current) return;
      if (scanMode === "prescription") mark("rx-request");
      let scan = await apiClient.createScan({
        gtin,
        source: params.source,
        previous: !params.switched && scanMode === "pack" && followUp
          ? {scanId: followUp.scanId, revision: followUp.revision} : undefined,
        scanMode,
        sampleId: params.sampleId,
        imageDataUrl: params.imageDataUrl,
        consentAccepted: true,
        locale,
      }, request.signal);

      if (generation !== scanGeneration.current) return;
      const sampleStrength = params.sampleId ? SAMPLE_STRENGTHS[params.sampleId] : undefined;
      if (params.source === "sample" && sampleStrength && scan.question?.id === "q-visible-strength") {
        scan = await apiClient.submitAnswer(scan.scanId, {
          questionId: scan.question.id,
          revision: scan.revision,
          answerValue: sampleStrength,
        });
      }
      if (generation !== scanGeneration.current) return;
      if (scan.uncertainty && scan.status==="unresolved") {
        lastFrame.current=null;
        if (scanMode==="pack" && scan.uncertainty.reasonCode!=="wrong_subject" && scan.uncertainty.reasonCode!=="unclear_subject") setActiveScan(scan);
        const detected = scan.uncertainty.detectedSubject;
        // Conflicting detections on the same image need a new photo, not a loop.
        if (detected && params.switched) {
          setIssue({title:labels.clearer,advice:words.alternative,offerUpload:true,speak:false});
          return;
        }
        recover(scanMode,scan.uncertainty,params.automaticFrame,detected ? switchPhoto(params) : undefined);
        return;
      }
      if (scan.status==="identified" && !await confirmResult(generation)) return;
      failures.current=0;
      clearRejection();
      setLastScanMode(scanMode);
      setActiveScan(scan);
      if (scan.question?.id.startsWith("pack-") && phase === "camera") {
        setCaptureHint(null);
        setPhase("camera");
        return;
      }
      setPhase("scan");
      const retryGuidance = scan.question?.id.startsWith("pack-") || scan.status === "unresolved";
      if ((!retryGuidance || scanVoice) && !usesVoiceResult(scan, scanMode, params.imageUri, params.source === "sample")) {
        void playScanAudio(scan);
      }
    } catch (err) {
      if (generation !== scanGeneration.current) return;
      if (params.source!=="sample") {
        setIssue({title:labels.failed,speak:false});
        return;
      }
      setError(err instanceof Error ? err.message : labels.failed);
    } finally {
      if (scanRequest.current === request) {
        scanRequest.current = null;
        scanPending.current = false;
        setScanModePending(null);
        setBusy(false);
      }
    }
  };

  const submitPrescriptionDataUrl = async (dataUrl: string, automaticFrame?: Uint8Array, source:SwitchPhoto["source"]="upload") => {
    if (!activeScan) return;
    const generation = scanGeneration.current;
    coach.observe();
    stopAllAudio();
    setIssue(undefined);
    setScanModePending("prescription");
    setCameraTarget("prescription");
    setBusy(true);
    setError(null);
    setCameraError(null);
    try {
      mark("rx-attach");
      const updated = await apiClient.attachPrescription(activeScan.scanId, {
        revision: activeScan.revision,
        prescriptionDataUrl: dataUrl,
      });

      if (generation !== scanGeneration.current) return;
      if (updated.uncertainty?.reasonCode === "wrong_subject" || updated.uncertainty?.reasonCode === "unclear_subject") {
        recover("prescription",updated.uncertainty,automaticFrame,switchPhoto({source,imageDataUrl:dataUrl}));
        return;
      }
      if (updated.status==="identified" && !await confirmResult(generation)) return;
      failures.current=0;
      clearRejection();
      setCameraTarget("pack");
      setActiveScan(updated);
      setPhase("scan");
      if (!updated.documentText) void playScanAudio(updated);
    } catch (err) {
      if (generation===scanGeneration.current) setIssue({title:labels.failed,speak:false});
    } finally {
      if (generation===scanGeneration.current) {
        setScanModePending(null);
        setBusy(false);
      }
    }
  };

  const handleUpload = async (target: ScanTarget = cameraTarget) => {
    if (picking || busy) return;
    const generation = scanGeneration.current;
    stopAllAudio();
    setPicking(true);
    try {
      await prepareSelection(generation,target);
    } catch {
      if (generation===scanGeneration.current) setIssue({title:labels.failed,speak:false});
    } finally {
      setPicking(false);
    }
  };

  const prepareSelection = async (generation: number, target: ScanTarget) => {
    const picked = await pickImageFile(target === "prescription");
    if (!picked || generation !== scanGeneration.current) return;
    if (picked.tooLarge) {
      const message = "Please upload a PDF smaller than 3 MB. All pages must be included.";
      setIssue({title:message,speak:false,offerUpload:true});
      return;
    }
    if (target === "prescription") mark("rx-upload");
    setPreviewImageUri(picked.previewUrl);
    setUploadStill(true);
    const prepared = await prepareUpload(picked.dataUrl, target === "pack");
    if (generation !== scanGeneration.current) return;
    if (!prepared) {
      if (target === "prescription") mark("rx-blur");
      setIssue({title:labels.clearer,advice:words.alternative,speak:false,offerUpload:true});
      return;
    }
    const finalDataUrl =
      target === "prescription"
        ? await autoCropDocumentDataUrl(prepared)
        : prepared;
    if (generation !== scanGeneration.current) return;
    if (target === "prescription" && activeScan?.status === "needs_prescription") {
      setUploadStill(true);
      setPreviewImageUri(picked.previewUrl);
      await submitPrescriptionDataUrl(finalDataUrl);
      return;
    }
    await startScan({
      source: "upload",
      scanMode: picked.fileName.toLowerCase().endsWith(".pdf") || prepared.startsWith("data:application/pdf") ? "prescription" : target,
      imageUri: picked.previewUrl,
      imageDataUrl: finalDataUrl,
    });
  };

  const handleCapture = async (best?: ReturnType<typeof cameraController.capture>, automaticFrame?: Uint8Array) => {
    if (!videoRef.current || frozen || picking || scanPending.current) return;
    if (videoRef.current.readyState<2 || !videoRef.current.videoWidth) {
      setCaptureHint(steadyHint);
      return;
    }
    const isDoc = cameraTarget === "prescription";
    if (isDoc) mark(automaticFrame ? "rx-auto" : "rx-manual");
    const maxDim = isDoc ? 1920 : followUp ? 1440 : 1080;
    const frame = best ?? cameraController.capture(videoRef.current, guideBoxRef.current, maxDim, isDoc);
    setPackReady(false);
    if (!frame) {
      setCaptureHint(steadyHint);
      return;
    }
    if (frame.isBlurry) {
      if (isDoc && automaticFrame) {
        // A moving preview is not another failed user attempt.
        setCaptureHint(steadyHint);
        return;
      }
      // Count distinct attempts, not every frame in a burst.
      if (!automaticFrame || Date.now()-lastBlur.current>=6000) {
        lastBlur.current=Date.now();
        const step = retryStep(++failures.current);
        if (step!=="guide") setIssue(step==="stop" ?
          {title:words.limit,advice:UI_TRANSLATIONS[locale].checkPharmacist,pharmacist:true,speak:true} :
          {title:labels.clearer,advice:words.alternative,offerUpload:true,speak:false});
      }
      setCaptureHint(steadyHint);
      return;
    }
    coach.observe();
    stopAllAudio();
    confirmCapture(false);
    setCaptureHint(null);
    if (cameraTarget === "prescription" && activeScan?.status === "needs_prescription") {
      await submitPrescriptionDataUrl(frame.dataUrl, automaticFrame, "camera");
      return;
    }
    await startScan({
      source: "camera",
      automaticFrame,
      scanMode: cameraTarget,
      imageUri: frame.previewUrl,
      imageDataUrl: frame.dataUrl,
    });
  };
  handleCaptureRef.current = handleCapture;

  const playScanAudio = async (
    scan: ScanStateResponse,
    speed: "normal" | "slower" = "normal",
    requested?: VoiceTopic | "document"
  ) => {
    stopAllAudio();
    const epoch = playbackEpochRef.current;
    const section = requested ?? (
      scan.status === "unresolved" ||
      scan.status === "needs_clarification" ||
      scan.status === "needs_prescription"
        ? "help"
        : scan.personalPrescription?.verificationState === "simulated_verified"
          ? "personal_prescription"
          : "product");
    setAudioError(false);
    const prompt = scan.question?.id;
    const current = () => epoch === playbackEpochRef.current && activeLocaleRef.current === locale;
    try {
      if (document.hidden || !current()) return;
      await mediaPlayer.play(prompt === "pack-flip" || prompt === "pack-closer"
        ? `/prompts/${locale}-${prompt === "pack-flip" ? "flip" : "closer"}.mp3`
        : signal => apiClient.streamPlayback({
          scanId: scan.scanId, revision: scan.revision, locale, speed, section,
          confirmedPrivatePlayback: section === "personal_prescription" || section === "document",
        }, signal), () => { if (current()) setIsSpeaking(true); });
    } catch {
      if (current()) setAudioError(true);
    } finally {
      if (current()) setIsSpeaking(false);
    }
  };

  const submitAnswer = async (answerValue: string, cantTell = false) => {
    if (!activeScan?.question || busy || scanPending.current) return;
    const finishing = answerValue === "finish-strip";
    const generation = scanGeneration.current;
    if (finishing) scanPending.current = true;
    if (answerValue === "rescan_back") {
      stopAllAudio();
      setPhase("camera");
      return;
    }
    stopAllAudio();
    mediaPlayer.unlock();
    setBusy(true);
    setError(null);
    try {
      const updated = await apiClient.submitAnswer(activeScan.scanId, {
        questionId: activeScan.question.id,
        revision: activeScan.question.revision,
        answerValue,
        cantTell,
      });
      if (generation !== scanGeneration.current) return;
      setActiveScan(updated);
      if (finishing && phase==="camera" && updated.uncertainty) { recover("pack",updated.uncertainty); return; }
      if (finishing) setPhase("scan");
      if (!finishing || scanVoice) void playScanAudio(updated);
    } catch (err) {
      if (generation !== scanGeneration.current) return;
      if (finishing && phase==="camera") setIssue({title:labels.failed,speak:false});
      else setError(err instanceof Error ? err.message : labels.failed);
    } finally {
      if (generation === scanGeneration.current) {
        if (finishing) scanPending.current = false;
        setBusy(false);
      }
    }
  };

  const handleUploadPrescription = async () => {
    if (!activeScan) return;
    const picked = await pickImageFile(true);
    if (!picked) return;
    if (picked.tooLarge) {
      const message = "Please upload a PDF smaller than 3 MB. All pages must be included.";
      if (phase === "camera") setCaptureHint(message);
      else setError(message);
      return;
    }
    const cropped = await autoCropDocumentDataUrl(picked.dataUrl);
    await submitPrescriptionDataUrl(cropped);
  };

  const handleDeclinePrescription = async () => {
    if (!activeScan) return;
    stopAllAudio();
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
    stopAllAudio();
    const epoch = playbackEpochRef.current;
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
      if (epoch !== playbackEpochRef.current || document.hidden) return;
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
        stopAllAudio();
        setVoiceTranscript(null);
        const epoch = playbackEpochRef.current;
        voiceStoppingRef.current = false;
        await voiceRecorder.start(() => {
          void finishVoiceRecording();
        });
        if (epoch !== playbackEpochRef.current || document.hidden) { voiceRecorder.cancel(); return; }
        setIsRecording(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Microphone unavailable.");
      }
      return;
    }

    await finishVoiceRecording();
  };

  const toggleSpeak = async (speed: "normal" | "slower" = "normal") => {
    if (!activeScan || isRecording) return;
    if (isSpeaking && speed === "normal") {
      stopAllAudio();
      return;
    }
    setError(null);
    mediaPlayer.unlock();
    await playScanAudio(activeScan, speed, activeScan.documentText ? "document" : undefined);
  };

  const restartToHome = () => restartScan("home");
  const restartScan = (destination: "home" | "camera") => {
    clearRejection();
    failures.current=0;
    scanGeneration.current++;
    scanRequest.current?.abort();
    scanRequest.current = null;
    scanPending.current = false;
    setBusy(false);
    setScanModePending(null);
    setPicking(false);
    voiceRecorder.cancel();
    setIsRecording(false);
    stopAllAudio();
    if (phase!=="camera" || destination!=="camera") cameraController.stop();
    if (activeScan?.scanId) void apiClient.revokeSession(activeScan.scanId).catch(() => {});
    setCameraError(null);
    setCaptureHint(null);
    setActiveScan(null);
    setIsSampleScan(false);
    setPreviewImageUri(null);
    setAudioError(false);
    setCameraTarget("pack");
    setError(null);
    setPhase(destination);
  };

  const sampleOptions = [
    { id: "sample_clear_otc", title: t("sampleClearOtc") },
    { id: "sample_lookalike_conflict", title: t("sampleLookalike") },
    { id: "sample_handwritten_rx", title: t("sampleHandwrittenRx") },
    { id: "sample_retired_label", title: t("sampleRetired") },
  ];

  const loaderMode = phase === "camera" ? cameraTarget : lastScanMode;

  const busyLoaderOverlay = busy && scanModePending ? (
    <ScanProgress mode={scanModePending} photo={previewImageUri ?? ""} locale={locale} close={restartToHome}/>
  ) : busy ? (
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
        <div className="page-shell app-intro" style={{ justifyContent: "center", alignItems: "center", animationDuration: `${introDuration}ms` }}>
          <AnimatedSymbol mode="loading" />
          <p style={{ fontSize: 16, fontWeight: 600, color: "var(--primary)" }}>
            {t("loaderText")}
          </p>
        </div>
      </div>
    );
  }

  if (phase === "onboarding") {
    const [heading,action,hint] = languageText[locale];
    return <main className="sage-mesh lp-start" lang={locale}>
      <div className="page-shell">
        <div className="lp-brand"><AnimatedSymbol mode="inline"/><span className="wordmark">OhoMed</span></div>
        <div>
          <h1>{heading}</h1>
          <LanguageWheelPicker value={locale} onChange={setLocale}/>
          <p>{hint}</p>
        </div>
        <button type="button" className="btn-primary" onClick={completeOnboarding}>
          {action}<ArrowRight size={19} strokeWidth={2.2}/>
        </button>
      </div>
    </main>;
  }

  const feedback = issue && <SubjectFeedback sample={isSampleScan} issue={issue} locale={locale} target={cameraTarget}
    photo={uploadStill ? issue.photo?.imageUri ?? previewImageUri ?? undefined : undefined}
    reviewName={issue.resetPack && activeScan?.uncertainty?.reasonCode==="missing_source" ? activeScan.uncertainty.labelName : undefined}
    autoSpeak={scanVoice && visible && !picking} close={restartToHome}
    upload={()=>void handleUpload(cameraTarget)}
    retry={target=>{
      if (busy || picking || scanPending.current) return;
      if (target!==cameraTarget && target===issue.switchTo && issue.photo) {
        restartScan("camera");
        setCameraTarget(target);
        mediaPlayer.unlock();
        void startScan({...issue.photo,scanMode:target,switched:true});
        return;
      }
      if (issue.resetPack || target!==cameraTarget) restartScan("camera");
      else {
        if (failures.current>=3) failures.current=0;
        stopAllAudio();
        clearRejection();
        setCaptureHint(null);
        setPhase("camera");
      }
      setCameraTarget(target);
    }}/>;
  if (feedback && phase==="scan") return <div className="sage-mesh">{feedback}</div>;

  if (phase === "camera") {
    const instruction = cameraPrompt==="light" ? words.light : cameraPrompt==="unclear" || isIntro
      ? t(cameraTarget==="pack"?"alignPackHint":"alignRxHint") : guidance[locale][cameraPrompt];
    const hint = cameraError ? labels.camera : showMissing ? instruction :
      captureHint ?? (targeted ? followUp.question!.prompt : instruction);
    return (
      <div className="camera-root" data-processing={busy} lang={locale}>
        <video hidden={!!cameraError} ref={videoRef} playsInline muted className="camera-video" />
        {busy && uploadStill && previewImageUri && !previewImageUri.startsWith("data:application/pdf") &&
          <img className="scan-still" src={previewImageUri} alt=""/>}
        <div className="camera-overlay">
          <div className="camera-top-wrap">
            <button className="camera-icon" onClick={restartToHome} aria-label={t("closeBtn")}><X/></button>
            {followUp ? <div className="camera-history">
              {previewImageUri && <img src={previewImageUri} alt=""/>}
              <span>{followUp.question?.printed
                ? <><strong>“{followUp.question.printed}”</strong> {stripText[locale].partial}</>
                : labels.more}</span>
              <b>{followUp.revision+1}/3</b>
            </div> : !activeScan ? (
              <div className="camera-mode-switch" role="group" aria-label={t("scanMedicine")}>
                {(["pack", "prescription"] as const).map(target =>
                  <button key={target} aria-pressed={cameraTarget === target} disabled={busy || picking}
                    className="camera-mode-pill" onClick={() => {
                      if (target !== cameraTarget) mediaPlayer.stop();
                      mediaPlayer.unlock();
                      setCaptureHint(null);
                      failures.current=0;
                      clearRejection();
                      setCameraTarget(target);
                    }}>{t(target === "pack" ? "medicineCardLabel" : "uploadPrescription")}</button>)}
              </div>
            ) : null}
          </div>
          <div className="camera-stage">
            {cameraTarget === "prescription" && !cameraError ? (
                <div className="doc-corners" aria-hidden="true">
                  <span className="doc-corner doc-corner--tl" />
                  <span className="doc-corner doc-corner--tr" />
                  <span className="doc-corner doc-corner--bl" />
                  <span className="doc-corner doc-corner--br" />
                </div>
            ) : null}
            {cameraTarget === "pack" && !cameraError && (
              <div ref={guideBoxRef} className="focus-zone" data-ready={packReady} data-glare={cameraPrompt === "glare"}>
                <span/><span/><span/><span/>
              </div>
            )}
            {cameraError && <Camera size={52}/>}
          </div>
          <div className="camera-bottom-wrap" inert={busy}>
            {followUp?.question?.allowCantTell ?
              <button className="strip-finish" disabled={busy || picking}
                onClick={() => void submitAnswer("finish-strip", true)}>{noMoreViews[locale]}</button> :
              !cameraError && !showMissing && <div className="camera-auto" data-ready={packReady}>
              {packReady ? <Check size={16}/> : <i/>}{labels.auto}
            </div>}
            <div role="status" aria-live={scanVoice && !cameraError ? "off" : "polite"}>
              <button className="camera-hint" data-missing={showMissing || captureHint===words.light}
                disabled={busy || !!cameraError || picking}
                aria-label={hint+" · "+t("listen")} onClick={()=>{mediaPlayer.unlock();coach.replay(cue);}}>
                <span key={hint}>{hint}</span>
              </button>
            </div>
            <div className="camera-actions">
              {!cameraError && <button className="camera-icon camera-voice" role="switch"
                aria-label={guidanceLabel[locale]} aria-checked={scanVoice}
                disabled={busy || picking} onClick={toggleScanVoice}>
                {scanVoice ? <Volume2 aria-hidden="true"/> : <VolumeX aria-hidden="true"/>}
              </button>}
              {!cameraError && <button className="camera-capture" disabled={busy || picking}
                onClick={() => void handleCapture()} aria-label={t("capturePack")}><Camera size={26}/></button>}
              <button disabled={busy || picking} onClick={() => handleUpload()} aria-label={t("uploadPhoto")}
                className={cameraError ? "btn-primary" : "camera-icon"}>
                {cameraTarget === "prescription" ? <FileText/> : <ImageIcon/>}
                {cameraError && t("uploadPhoto")}
              </button>
            </div>
          </div>
        </div>
        {busy && <ScanIndicator mode={scanModePending ?? cameraTarget} locale={locale} success={success}/>}
        {feedback}
      </div>
    );
  }

  if (phase === "scan" && activeScan && previewImageUri && lastScanMode === "pack" &&
      (followUp || (activeScan.status === "unresolved" && activeScan.uncertainty))) {
    return <>
      <ScanRetry locale={locale} scan={activeScan} photo={previewImageUri} close={restartToHome}
        camera={() => {
          if (followUp) { stopAllAudio(); setCameraTarget("pack"); setPhase("camera"); }
          else restartScan("camera");
        }}
        finish={() => void submitAnswer("finish-strip", true)} upload={handleUpload} listen={toggleSpeak} speaking={isSpeaking} audioError={audioError} error={error}/>
      {busyLoaderOverlay}
    </>;
  }

  if (phase === "scan" && activeScan &&
      usesVoiceResult(activeScan, lastScanMode, previewImageUri, isSampleScan)) {
    return <MedicineResult key={activeScan.scanId + ":" + activeScan.revision}
      scan={activeScan} sample={isSampleScan} announce={scanVoice} photo={previewImageUri ?? ""} locale={locale} askLabel={askLabel[locale]}
      changeLanguage={next => { if (next !== locale) setLocale(next); }}
      restart={isSampleScan ? restartToHome : () => { restartScan("camera"); if (activeScan.documentText) setCameraTarget("prescription"); }} />;
  }

  if (phase === "scan" && activeScan) {
    return (
      <div className="sage-mesh">
        <div className="page-shell page-shell--with-dock">
          <div className={`top-bar top-bar--sticky ${headerHidden ? "top-bar--hidden" : ""}`}>
            <span className="wordmark">OhoMed</span>
            <LanguagePill locale={locale} onChange={setLocale} onOpen={stopAllAudio} />
          </div>

          <div className="center-col scan-hero">
            <button
              type="button"
              className="speaking-orb-wrap"
              onClick={() => {
                if (isRecording || (activeScan.status === "needs_clarification" && activeScan.question?.inputModes.includes("voice"))) {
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
                          : t("medicineCardLabel")}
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
                    ? activeScan.uncertainty?.heading ?? t("cannotConfirm")
                    : activeScan.product?.productId === "scanned-prescription" ||
                        lastScanMode === "prescription"
                      ? t("yourPrescription")
                      : t("hereIsWhatIFound")}
            </h1>

            {audioError && <p role="alert">{guidance[locale].unavailable}</p>}
            {activeScan.uncertainty && <p role="status" style={{textAlign:"center"}}>
              {activeScan.uncertainty.explanation} {activeScan.uncertainty.nextUsefulAction}
            </p>}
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
                      stopAllAudio();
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
                    stopAllAudio();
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
                {activeScan.documentText ? activeScan.documentSections?.map(({kind, lines}) => (
                  <div className="med-row" key={kind}>
                    <span className="med-row__key">{prescriptionHeading(locale, kind)}</span>
                    <span className="med-row__val" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>
                      {lines.join("\n")}
                    </span>
                  </div>
                )) : <div className="med-row">
                  <span className="med-row__key">{t("directions")}</span>
                  <span className="med-row__val">{activeScan.personalPrescription?.dose ??
                    activeScan.product.genericIngredients.map((i) => i.name).join(", ")}</span>
                </div>}
              </div>

              {activeScan.documentText && <p className="med-card__note">{activeScan.learn?.precautions[0]}</p>}
              <div className="rx-card__actions">
                <button
                  type="button"
                  className="btn-soft"
                  onClick={() => {
                    stopAllAudio();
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
                    stopAllAudio();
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
                    disabled={isRecording}
                    onClick={() => toggleSpeak("normal")}
                  >
                    {isSpeaking ? t("stopSpeaking") : t("listen")}
                  </button>
                  <button
                    type="button"
                    className="btn-circle"
                    disabled={isRecording}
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

  return <div className="sage-mesh oh-surface">
    <Home locale={locale} changeLanguage={setLocale} labels={ui} greeting={t(getTimeGreetingKey())}
      samples={sampleOptions} sample={sampleId => {
        const scanMode = sampleId === "sample_handwritten_rx" ? "prescription" : "pack";
        setCameraTarget(scanMode);
        void startScan({source:"sample", sampleId, scanMode});
      }}
      open={target => {
        mediaPlayer.unlock();
        setError(null);
        setCameraTarget(target);
        setPhase("camera");
      }}
      upload={target => { setCameraTarget(target); void handleUpload(target); }}
      disabled={busy || picking} error={error}/>
    {busyLoaderOverlay}
    {feedback}
  </div>;
}
