import { and, eq, gt, lt } from 'drizzle-orm';
import { getDb, sessions } from '../db';

export const SESSION_COOKIE = 'bv_session';
export const STATE_COOKIE = 'bv_oauth_state';
const SESSION_SECONDS = 7 * 24 * 60 * 60; // phiên đăng nhập sống 7 ngày

export type SessionUser = { githubId: number; login: string };

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export function randomToken(bytes = 32): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return toHex(new Uint8Array(digest));
}

export const cookieOptions = (maxAge: number, path = '/') => ({
  httpOnly: true,
  secure: import.meta.env.PROD, // bản thật bắt buộc HTTPS; chạy localhost thì tắt
  sameSite: 'lax' as const,
  path,
  maxAge,
});

export async function createSession(user: SessionUser) {
  const db = getDb();
  const token = randomToken();
  await db.insert(sessions).values({
    id: await sha256Hex(token),
    githubId: user.githubId,
    login: user.login,
    expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000),
  });
  // dọn các phiên đã hết hạn
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  return { token, maxAge: SESSION_SECONDS };
}

export async function getSessionUser(token: string): Promise<SessionUser | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, await sha256Hex(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return row ? { githubId: row.githubId, login: row.login } : null;
}

export async function deleteSession(token: string) {
  await getDb().delete(sessions).where(eq(sessions.id, await sha256Hex(token)));
}
