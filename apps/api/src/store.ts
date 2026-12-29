import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { FeverGuide, LocaleCode } from "@ohomed/contracts";
import type { ScanSessionInput } from "@ohomed/domain";

export interface StoredScanSession extends ScanSessionInput {
  locale: LocaleCode;
  createdAt: number;
  revoked: boolean;
}

const sessions = new Map<string, StoredScanSession>();
type VoiceTurn = {scanId:string; revision:number; locale:LocaleCode; text:string; private:boolean; guide?:FeverGuide; items?:string[]; showTopics?:boolean};
const voiceTurns = new Map<string, VoiceTurn>();
export function createVoiceTurn(turn: VoiceTurn): string {
  const id = `turn_${randomUUID()}`;
  if (voiceTurns.size >= 240) voiceTurns.delete(voiceTurns.keys().next().value!);
  voiceTurns.set(id, turn);
  return id;
}

export function getVoiceTurn(id: string): VoiceTurn | undefined {
  return voiceTurns.get(id);
}

function getSessionSecret(): string {
  return process.env.SARVAM_API_KEY?.trim() || "ohomed-local-session-secret";
}

export function signSessionToken(session: StoredScanSession): string {
  const payload = Buffer.from(JSON.stringify(session), "utf-8").toString("base64url");
  const sig = createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): StoredScanSession | undefined {
  if (!token) return undefined;
  const parts = token.split(".");
  if (parts.length !== 2) return undefined;
  const [payload, sig] = parts;
  if (!payload || !sig) return undefined;
  const expected = createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as StoredScanSession;
    return parsed && parsed.scanId && !parsed.revoked ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function createSession(session: StoredScanSession): void {
  sessions.set(session.scanId, session);
}

export function getSession(scanId: string, fallbackToken?: string): StoredScanSession | undefined {
  const session = sessions.get(scanId);
  if (session?.revoked) return undefined;
  // A follow-up frame may have landed on another serverless instance.
  // Prefer its newer signed revision, but never roll the local state back.
  const hydrated = verifySessionToken(fallbackToken);
  if (hydrated && hydrated.scanId === scanId && (!session || hydrated.revision > session.revision)) {
    sessions.set(scanId, hydrated);
    return hydrated;
  }
  return session;
}

export function revokeSession(scanId: string): boolean {
  const session = sessions.get(scanId);
  if (!session) return false;
  session.revoked = true;
  sessions.delete(scanId);
  for (const [id, turn] of voiceTurns) if (turn.scanId === scanId) voiceTurns.delete(id);
  return true;
}
