import { createHash, randomBytes } from "node:crypto";
import { db } from "./db.js";

export const SESSION_COOKIE = "booking_session";
export const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

const insertSession = db.prepare(
  "INSERT INTO sessions (token_hash, account_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
);
const findSession = db.prepare(
  "SELECT account_id FROM sessions WHERE token_hash = ? AND expires_at > ?",
);
const deleteSession = db.prepare("DELETE FROM sessions WHERE token_hash = ?");
const deleteExpiredSessions = db.prepare("DELETE FROM sessions WHERE expires_at <= ?");

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createSession(accountId: number): string {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  deleteExpiredSessions.run(now.toISOString());
  insertSession.run(
    hashToken(token),
    accountId,
    now.toISOString(),
    new Date(now.getTime() + SESSION_LIFETIME_MS).toISOString(),
  );
  return token;
}

export function getSessionToken(cookieHeader: string | undefined): string | null {
  const cookie = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(SESSION_COOKIE + "="));

  return cookie ? cookie.slice(SESSION_COOKIE.length + 1) : null;
}

export function endSession(token: string): boolean {
  const tokenHash = hashToken(token);
  const wasActive = findSession.get(tokenHash, new Date().toISOString()) !== undefined;
  deleteSession.run(tokenHash);
  return wasActive;
}
