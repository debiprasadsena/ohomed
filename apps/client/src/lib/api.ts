import type {
  AttachPrescriptionRequest,
  CreateScanRequest,
  LocaleCode,
  PlaybackRequest,
  PlaybackResponse,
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

export interface ExtendedPlaybackResponse extends PlaybackResponse {
  audioBase64?: string;
  provider?: "sarvam_bulbul" | "browser_fallback";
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

export const apiClient = {
  getUiStrings(locale: LocaleCode): Promise<{ locale: LocaleCode; strings: Record<string, string> }> {
    return requestJson<{ locale: LocaleCode; strings: Record<string, string> }>(
      `/api/i18n/${encodeURIComponent(locale)}`
    );
  },
  getScan(scanId: string, locale?: LocaleCode): Promise<ScanStateResponse> {
    const q = locale ? `?locale=${encodeURIComponent(locale)}` : "";
    return requestJson<ScanStateResponse>(`/api/scans/${encodeURIComponent(scanId)}${q}`);
  },
  createScan(payload: CreateScanRequest): Promise<ScanStateResponse> {
    return requestJson<ScanStateResponse>("/api/scans", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  submitAnswer(scanId: string, payload: SubmitAnswerRequest): Promise<ScanStateResponse> {
    return requestJson<ScanStateResponse>(`/api/scans/${encodeURIComponent(scanId)}/answers`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  attachPrescription(
    scanId: string,
    payload: AttachPrescriptionRequest
  ): Promise<ScanStateResponse> {
    return requestJson<ScanStateResponse>(
      `/api/scans/${encodeURIComponent(scanId)}/prescription`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },
  transcribeVoice(scanId: string, payload: VoiceAnswerRequest): Promise<VoiceAnswerResponse> {
    return requestJson<VoiceAnswerResponse>(
      `/api/scans/${encodeURIComponent(scanId)}/voice-answer`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },
  requestPlayback(scanId: string, payload: PlaybackRequest): Promise<ExtendedPlaybackResponse> {
    return requestJson<ExtendedPlaybackResponse>(
      `/api/results/${encodeURIComponent(scanId)}/playback`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },
  revokeSession(scanId: string): Promise<{ revoked: boolean }> {
    return requestJson<{ revoked: boolean }>(`/api/sessions/${encodeURIComponent(scanId)}`, {
      method: "DELETE",
    });
  },
};
