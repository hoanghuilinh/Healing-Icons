// Admin sessions. Two ways in:
// - GitHub (recommended): GITHUB_CLIENT_ID + GITHUB_CLIENT_SECRET (an OAuth App) and
//   ADMIN_GITHUB_USERS = comma-separated GitHub logins allowed to use /admin.
// - Password: ADMIN_PASSWORD. Remove it to turn password login off.
// The session cookie is "<expires>.<user>.<hmac>", user = GitHub login or "password".
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "hi_admin";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days
export const PASSWORD_USER = "password";

function secret() {
  const s = process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || process.env.GITHUB_CLIENT_SECRET;
  if (!s) throw new Error("Chưa cấu hình đăng nhập admin (ADMIN_PASSWORD hoặc GitHub OAuth)");
  return s;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export const loginMethods = () => ({
  password: !!process.env.ADMIN_PASSWORD,
  github: !!(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
});

/** GitHub logins allowed into /admin (lowercase). */
export const allowedGithubUsers = () =>
  (process.env.ADMIN_GITHUB_USERS ?? "")
    .split(",")
    .map((u) => u.trim().toLowerCase())
    .filter(Boolean);

export function checkPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  return !!expected && safeEqual(password, expected);
}

export function createSessionToken(user: string) {
  const expires = String(Date.now() + SESSION_MAX_AGE * 1000);
  const who = Buffer.from(user).toString("base64url");
  return `${expires}.${who}.${sign(`${expires}.${who}`)}`;
}

/** The signed-in user, or null. */
export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const [expires, who, sig] = token.split(".");
  if (!expires || !who || !sig || Number(expires) < Date.now()) return null;
  try {
    if (!safeEqual(sig, sign(`${expires}.${who}`))) return null;
  } catch {
    return null;
  }
  const user = Buffer.from(who, "base64url").toString();
  // A GitHub user removed from ADMIN_GITHUB_USERS loses access immediately.
  if (user !== PASSWORD_USER && !allowedGithubUsers().includes(user.toLowerCase())) return null;
  if (user === PASSWORD_USER && !loginMethods().password) return null;
  return user;
}

export async function adminUser() {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export async function isAdmin() {
  return (await adminUser()) !== null;
}

export const sessionCookie = (user: string) => ({
  name: SESSION_COOKIE,
  value: createSessionToken(user),
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE,
});

// --- Password brute-force protection -------------------------------------------
// Per server instance (serverless instances share no memory), on top of a fixed delay.
const failures = new Map<string, { count: number; until: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;

export function loginBlocked(ip: string) {
  const f = failures.get(ip);
  return !!f && f.count >= MAX_FAILURES && f.until > Date.now();
}

export function recordLoginFailure(ip: string) {
  const f = failures.get(ip);
  const fresh = !f || f.until < Date.now();
  failures.set(ip, { count: fresh ? 1 : f.count + 1, until: Date.now() + WINDOW_MS });
}

export const clearLoginFailures = (ip: string) => failures.delete(ip);
