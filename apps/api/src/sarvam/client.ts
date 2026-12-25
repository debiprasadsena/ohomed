import type { LocaleCode } from "@ohomed/contracts";

const SARVAM_BASE_URL = process.env.SARVAM_API_BASE_URL ?? "https://api.sarvam.ai";
const SARVAM_TIMEOUT_MS = 12_000;

export interface ParsedLine {
  lineId: string;
  text: string;
}

export interface SarvamConfigStatus {
  liveEnabled: boolean;
}

export function getSarvamStatus(): SarvamConfigStatus {
  return { liveEnabled: Boolean(process.env.SARVAM_API_KEY) };
}

function getApiKey(): string | null {
  return process.env.SARVAM_API_KEY?.trim() || null;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = SARVAM_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Server-side wrapper for Sarvam Document AI, 105B, Saaras, Translate, and Bulbul.
 * Falls back to deterministic mock responses when SARVAM_API_KEY is unset.
 */
export const sarvamClient = {
  async synthesizeSpeech(params: {
    text: string;
    locale: LocaleCode;
    speed: "normal" | "slower";
  }): Promise<{ audioBase64?: string; provider: "sarvam_bulbul" | "browser_fallback" }> {
    const apiKey = getApiKey();
    if (!apiKey) {
      return { provider: "browser_fallback" };
    }

    const langMap: Record<LocaleCode, string> = {
      en: "en-IN",
      hi: "hi-IN",
      or: "od-IN",
      ml: "ml-IN",
      kn: "kn-IN",
      te: "te-IN",
      ta: "ta-IN",
      mr: "mr-IN",
    };

    const res = await fetchWithTimeout(`${SARVAM_BASE_URL}/text-to-speech`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        inputs: [params.text],
        target_language_code: langMap[params.locale],
        pace: params.speed === "slower" ? 0.8 : 1.0,
        model: "bulbul:v2",
      }),
    });

    if (!res.ok) {
      return { provider: "browser_fallback" };
    }

    const data = (await res.json()) as { audios?: string[] };
    const audioBase64 = data.audios?.[0];
    return audioBase64
      ? { audioBase64, provider: "sarvam_bulbul" }
      : { provider: "browser_fallback" };
  },

  async translateText(params: {
    text: string;
    sourceLocale: LocaleCode;
    targetLocale: LocaleCode;
  }): Promise<{ translatedText: string; provider: "sarvam_translate" | "mock" }> {
    const apiKey = getApiKey();
    if (!apiKey || params.sourceLocale === params.targetLocale) {
      return { translatedText: params.text, provider: "mock" };
    }

    const langMap: Record<LocaleCode, string> = {
      en: "en-IN",
      hi: "hi-IN",
      or: "od-IN",
      ml: "ml-IN",
      kn: "kn-IN",
      te: "te-IN",
      ta: "ta-IN",
      mr: "mr-IN",
    };

    const res = await fetchWithTimeout(`${SARVAM_BASE_URL}/translate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        input: params.text,
        source_language_code: langMap[params.sourceLocale],
        target_language_code: langMap[params.targetLocale],
      }),
    });

    if (!res.ok) {
      return { translatedText: params.text, provider: "mock" };
    }

    const data = (await res.json()) as { translated_text?: string };
    return {
      translatedText: data.translated_text ?? params.text,
      provider: "sarvam_translate",
    };
  },
};
