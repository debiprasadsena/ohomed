import { missingSubject, type ScanTarget } from "@ohomed/contracts";
import { mediaPlayer } from "./media";
import type {
  AttachPrescriptionRequest,
  CreateScanRequest,
  LocaleCode,
  PlaybackRequest,

  ScanStateResponse,
  SubmitAnswerRequest,
  VoiceAnswerRequest,
  VoiceAnswerResponse,
} from "@ohomed/contracts";

function getApiOrigin(): string {
  const configured = import.meta.env.VITE_API_ORIGIN as string | undefined;
  if (configured?.trim()) return configured.trim();
  return "";
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const origin = getApiOrigin();
  let res: Response;
  try {
    res = await fetch(`${origin}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    init?.signal?.throwIfAborted();
    throw new Error(`Cannot reach OhoMed API at ${origin}. Make sure "npm run dev:api" is running.`);
  }

  const text = await res.text();
  let data: (T & { message?: string }) | null = null;
  try {
    data = text ? (JSON.parse(text) as T & { message?: string }) : null;
  } catch {
    throw new Error(`Unexpected response from ${origin}${path} (${res.status}).`);
  }

  if (!res.ok || !data) {
    throw new Error(data?.message ?? `Request failed (${res.status})`);
  }
  return data;
}

const sessionTokens = new Map<string, string>();

function sessionHeaders(scanId?: string): Record<string, string> {
  if (!scanId) return {};
  const token = sessionTokens.get(scanId);
  return token ? { "X-OhoMed-Session": token } : {};
}

function captureSessionToken(scan: ScanStateResponse): ScanStateResponse {
  if (scan.sessionToken) {
    sessionTokens.set(scan.scanId, scan.sessionToken);
  }
  return scan;
}

export const apiClient = {
  async prompt(text:string, locale:LocaleCode, signal:AbortSignal) {
    const result = await requestJson<{audioBase64?:string}>("/api/tts", {
      method:"POST", signal, body:JSON.stringify({locale,text}),
    });
    if (!result.audioBase64) throw new Error("Prompt unavailable");
    return new Response(Uint8Array.from(atob(result.audioBase64), c => c.charCodeAt(0)),
      {headers:{"Content-Type":"audio/mpeg"}});
  },
  async speakMissing(target: ScanTarget, locale: LocaleCode, unclear: boolean, detectedSubject?: ScanTarget) {
    const reason = missingSubject(target,locale,"",1,unclear,detectedSubject).uncertainty!;
    const text = reason.explanation + " " + reason.nextUsefulAction;
    try {
      await mediaPlayer.play(async signal => {
        try {
          const result = await requestJson<{audioBase64?:string}>("/api/tts", {
            method:"POST", signal, body:JSON.stringify({locale,text}),
          });
          if (result.audioBase64) {
            return new Response(Uint8Array.from(atob(result.audioBase64), c => c.charCodeAt(0)),
              {headers:{"Content-Type":"audio/mpeg"}});
          }
        } catch { signal.throwIfAborted(); }
        const prompt = (detectedSubject ?? target) === "pack" ? "alignPackHint" : "alignRxHint";
        return fetch(`/prompts/${locale}-${prompt}.mp3`, {signal});
      });
    } catch { /* The same guidance remains visible if audio is blocked. */ }
  },
  getUiStrings(locale: LocaleCode): Promise<{ locale: LocaleCode; strings: Record<string, string> }> {
    return requestJson<{ locale: LocaleCode; strings: Record<string, string> }>(
      `/api/i18n/${encodeURIComponent(locale)}`
    );
  },
  async getScan(scanId: string, locale?: LocaleCode): Promise<ScanStateResponse> {
    const q = locale ? `?locale=${encodeURIComponent(locale)}` : "";
    const res = await requestJson<ScanStateResponse>(`/api/scans/${encodeURIComponent(scanId)}${q}`, {
      headers: sessionHeaders(scanId),
    });
    return captureSessionToken(res);
  },
  async createScan(payload: CreateScanRequest, signal?: AbortSignal): Promise<ScanStateResponse> {
    const res = await requestJson<ScanStateResponse>("/api/scans", {
      method: "POST",
      signal,
      headers: sessionHeaders(payload.previous?.scanId),
      body: JSON.stringify(payload),
    });
    return captureSessionToken(res);
  },
  async submitAnswer(scanId: string, payload: SubmitAnswerRequest): Promise<ScanStateResponse> {
    const res = await requestJson<ScanStateResponse>(`/api/scans/${encodeURIComponent(scanId)}/answers`, {
      method: "POST",
      headers: sessionHeaders(scanId),
      body: JSON.stringify(payload),
    });
    return captureSessionToken(res);
  },
  async attachPrescription(
    scanId: string,
    payload: AttachPrescriptionRequest
  ): Promise<ScanStateResponse> {
    const res = await requestJson<ScanStateResponse>(
      `/api/scans/${encodeURIComponent(scanId)}/prescription`,
      {
        method: "POST",
        headers: sessionHeaders(scanId),
        body: JSON.stringify(payload),
      }
    );
    return captureSessionToken(res);
  },
  transcribeVoice(scanId: string, payload: VoiceAnswerRequest, signal?: AbortSignal): Promise<VoiceAnswerResponse> {
    return requestJson<VoiceAnswerResponse>(
      `/api/scans/${encodeURIComponent(scanId)}/voice-answer`,
      {
        method: "POST",
        signal, headers: sessionHeaders(scanId),
        body: JSON.stringify(payload),
      }
    );
  },
  streamPlayback(payload: PlaybackRequest, signal: AbortSignal) {
    return fetch(`${getApiOrigin()}/api/results/${encodeURIComponent(payload.scanId)}/playback`, {
      method: "POST", signal, cache: "no-store",
      headers: { "Content-Type": "application/json", ...sessionHeaders(payload.scanId) },
      body: JSON.stringify({ ...payload, stream: true }),
    });
  },
  revokeSession(scanId: string): Promise<{ revoked: boolean }> {
    sessionTokens.delete(scanId);
    return requestJson<{ revoked: boolean }>(`/api/sessions/${encodeURIComponent(scanId)}`, {
      method: "DELETE",
    });
  },
};
