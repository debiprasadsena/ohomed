import type {
  AttachPrescriptionRequest,
  CreateScanRequest,
  PlaybackRequest,
  PlaybackResponse,
  ScanStateResponse,
  SubmitAnswerRequest,
} from "@ohomed/contracts";

export interface ExtendedPlaybackResponse extends PlaybackResponse {
  audioBase64?: string;
  provider?: "sarvam_bulbul" | "browser_fallback";
}

const API_ORIGIN = process.env.EXPO_PUBLIC_API_ORIGIN ?? "http://localhost:4000";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_ORIGIN}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new Error(`Cannot reach OhoMed API at ${API_ORIGIN}. Run "npm run dev:api".`);
  }

  const text = await res.text();
  let data: (T & { message?: string }) | null = null;
  try {
    data = text ? (JSON.parse(text) as T & { message?: string }) : null;
  } catch {
    throw new Error(
      `Unexpected non-JSON response from ${API_ORIGIN}${path} (${res.status}). Make sure "npm run dev:api" is running.`
    );
  }

  if (!res.ok || !data) {
    throw new Error(data?.message ?? `Request failed (${res.status})`);
  }
  return data;
}

export const apiClient = {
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
