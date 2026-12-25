import type { LocaleCode } from "@ohomed/contracts";
import type { ScanSessionInput } from "@ohomed/domain";

export interface StoredScanSession extends ScanSessionInput {
  locale: LocaleCode;
  createdAt: number;
  revoked: boolean;
}

const sessions = new Map<string, StoredScanSession>();

export function createSession(session: StoredScanSession): void {
  sessions.set(session.scanId, session);
}

export function getSession(scanId: string): StoredScanSession | undefined {
  const session = sessions.get(scanId);
  if (!session || session.revoked) return undefined;
  return session;
}

export function revokeSession(scanId: string): boolean {
  const session = sessions.get(scanId);
  if (!session) return false;
  session.revoked = true;
  sessions.delete(scanId);
  return true;
}
