import { z } from "zod";

export const LocaleCodeSchema = z.enum([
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
]);
export type LocaleCode = z.infer<typeof LocaleCodeSchema>;

export const LanguageCapabilitySchema = z.object({
  code: LocaleCodeSchema,
  nativeName: z.string(),
  englishName: z.string(),
  rtl: z.boolean(),
  services: z.object({
    interface: z.boolean(),
    ocr: z.boolean(),
    speechInput: z.boolean(),
    playback: z.boolean(),
  }),
  reviewStatus: z.enum(["reviewed", "draft", "unavailable"]),
  fallbackPlaybackLocale: LocaleCodeSchema.optional(),
});

export type LanguageCapability = z.infer<typeof LanguageCapabilitySchema>;

export const LANGUAGE_CAPABILITIES: Record<LocaleCode, LanguageCapability> = {
  en: {
    code: "en",
    nativeName: "English",
    englishName: "English",
    rtl: false,
    services: { interface: true, ocr: true, speechInput: true, playback: true },
    reviewStatus: "reviewed",
  },
  hi: {
    code: "hi",
    nativeName: "हिन्दी",
    englishName: "Hindi",
    rtl: false,
    services: { interface: true, ocr: true, speechInput: true, playback: true },
    reviewStatus: "reviewed",
  },
  or: {
    code: "or",
    nativeName: "ଓଡ଼ିଆ",
    englishName: "Odia",
    rtl: false,
    services: { interface: true, ocr: true, speechInput: true, playback: true },
    reviewStatus: "reviewed",
  },
  ml: {
    code: "ml",
    nativeName: "മലയാളം",
    englishName: "Malayalam",
    rtl: false,
    services: { interface: true, ocr: true, speechInput: true, playback: true },
    reviewStatus: "draft",
    fallbackPlaybackLocale: "en",
  },
  kn: {
    code: "kn",
    nativeName: "ಕನ್ನಡ",
    englishName: "Kannada",
    rtl: false,
    services: { interface: true, ocr: true, speechInput: true, playback: true },
    reviewStatus: "draft",
    fallbackPlaybackLocale: "en",
  },
  te: {
    code: "te",
    nativeName: "తెలుగు",
    englishName: "Telugu",
    rtl: false,
    services: { interface: true, ocr: true, speechInput: true, playback: true },
    reviewStatus: "draft",
    fallbackPlaybackLocale: "en",
  },
  ta: {
    code: "ta",
    nativeName: "தமிழ்",
    englishName: "Tamil",
    rtl: false,
    services: { interface: true, ocr: true, speechInput: true, playback: true },
    reviewStatus: "draft",
    fallbackPlaybackLocale: "en",
  },
  mr: {
    code: "mr",
    nativeName: "मराठी",
    englishName: "Marathi",
    rtl: false,
    services: { interface: true, ocr: true, speechInput: true, playback: true },
    reviewStatus: "draft",
    fallbackPlaybackLocale: "en",
  },
  bn: {
    code: "bn",
    nativeName: "বাংলা",
    englishName: "Bengali",
    rtl: false,
    services: { interface: true, ocr: true, speechInput: true, playback: true },
    reviewStatus: "draft",
    fallbackPlaybackLocale: "en",
  },
  gu: {
    code: "gu",
    nativeName: "ગુજરાતી",
    englishName: "Gujarati",
    rtl: false,
    services: { interface: true, ocr: true, speechInput: true, playback: true },
    reviewStatus: "draft",
    fallbackPlaybackLocale: "en",
  },
  pa: {
    code: "pa",
    nativeName: "ਪੰਜਾਬੀ",
    englishName: "Punjabi",
    rtl: false,
    services: { interface: true, ocr: true, speechInput: true, playback: true },
    reviewStatus: "draft",
    fallbackPlaybackLocale: "en",
  },
};

