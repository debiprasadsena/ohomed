import { UI_TRANSLATIONS, type LocaleCode, type ScanStateResponse } from "@ohomed/contracts";
import { sarvamClient } from "../sarvam/client.js";

export const EN_UI_STRINGS = {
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
} as const;

export type UiDictionary = Record<keyof typeof EN_UI_STRINGS, string>;

const uiCache = new Map<LocaleCode, UiDictionary>(
  (Object.entries(UI_TRANSLATIONS) as Array<[LocaleCode, UiDictionary]>).map(([k, v]) => [
    k,
    { ...EN_UI_STRINGS, ...v },
  ])
);
const textCache = new Map<string, string>();

async function translateCachedWithStatus(
  text: string,
  locale: LocaleCode
): Promise<{ text: string; ok: boolean }> {
  if (locale === "en" || !text.trim()) return { text, ok: true };
  const key = `${locale}::${text}`;
  const hit = textCache.get(key);
  if (hit) return { text: hit, ok: true };

  try {
    const res = await sarvamClient.translateText({
      text,
      sourceLocale: "en",
      targetLocale: locale,
    });
    if (res.provider === "sarvam_translate") {
      textCache.set(key, res.translatedText);
      return { text: res.translatedText, ok: true };
    }
    return { text: res.translatedText, ok: false };
  } catch {
    return { text, ok: false };
  }
}

async function translateCached(text: string, locale: LocaleCode): Promise<string> {
  const res = await translateCachedWithStatus(text, locale);
  return res.text;
}

/**
 * Translates the UI dictionary once per locale via Sarvam Translate and caches it in memory.
 */
export async function getLocalizedUiStrings(locale: LocaleCode): Promise<UiDictionary> {
  const cached = uiCache.get(locale);
  if (cached) return cached;

  const entries = Object.entries(EN_UI_STRINGS) as Array<[keyof UiDictionary, string]>;
  const translatedEntries: Array<readonly [keyof UiDictionary, string]> = [];
  let allOk = true;

  for (let i = 0; i < entries.length; i += 8) {
    const batch = entries.slice(i, i + 8);
    const batchResults = await Promise.all(
      batch.map(async ([k, v]) => {
        const res = await translateCachedWithStatus(v, locale);
        if (!res.ok) allOk = false;
        return [k, res.text] as const;
      })
    );
    translatedEntries.push(...batchResults);
  }

  const dict = Object.fromEntries(translatedEntries) as UiDictionary;
  if (allOk || !process.env.SARVAM_API_KEY?.trim()) {
    uiCache.set(locale, dict);
  }
  return dict;
}

const PREWARM_LOCALES: LocaleCode[] = ["hi", "or", "ml", "kn", "te", "ta", "mr", "bn", "gu", "pa"];

export async function warmAllLocales(): Promise<void> {
  for (const loc of PREWARM_LOCALES) {
    try {
      await getLocalizedUiStrings(loc);
    } catch {
      // continue warming remaining locales
    }
  }
}

export async function localizeScanResponse(
  scan: ScanStateResponse,
  locale: LocaleCode
): Promise<ScanStateResponse> {
  if (locale === "en") return scan;

  const copy: ScanStateResponse = { ...scan };
  const tasks: Array<Promise<void>> = [];

  if (scan.question) {
    const q = scan.question;
    tasks.push(
      Promise.all([
        translateCached(q.prompt, locale),
        Promise.all(q.options.map(async (opt) => ({ ...opt, label: await translateCached(opt.label, locale) }))),
      ]).then(([prompt, options]) => {
        copy.question = { ...q, prompt, options };
      })
    );
  }

  if (scan.learn) {
    const l = scan.learn;
    tasks.push(
      Promise.all([
        Promise.all(l.commonUses.map((u) => translateCached(u, locale))),
        Promise.all(l.precautions.map((p) => translateCached(p, locale))),
        Promise.all(l.sideEffects.map((s) => translateCached(s, locale))),
      ]).then(([commonUses, precautions, sideEffects]) => {
        copy.learn = { ...l, commonUses, precautions, sideEffects };
      })
    );
  }

  if (scan.nonPrescription?.applicable) {
    const np = scan.nonPrescription;
    tasks.push(
      Promise.all([
        np.generalLabelNote ? translateCached(np.generalLabelNote, locale) : Promise.resolve(undefined),
        np.directions ? translateCached(np.directions, locale) : Promise.resolve(undefined),
        np.durationLimit ? translateCached(np.durationLimit, locale) : Promise.resolve(undefined),
      ]).then(([generalLabelNote, directions, durationLimit]) => {
        copy.nonPrescription = { ...np, generalLabelNote, directions, durationLimit };
      })
    );
  }

  if (scan.uncertainty) {
    const u = scan.uncertainty;
    tasks.push(
      Promise.all([
        translateCached(u.missingOrConflictingField, locale),
        translateCached(u.explanation, locale),
        translateCached(u.nextUsefulAction, locale),
      ]).then(([missingOrConflictingField, explanation, nextUsefulAction]) => {
        copy.uncertainty = { ...u, missingOrConflictingField, explanation, nextUsefulAction };
      })
    );
  }

  await Promise.all(tasks);
  return copy;
}

