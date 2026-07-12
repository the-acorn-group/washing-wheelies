import { createHmac, timingSafeEqual } from "node:crypto";
import type { AstroCookies } from "astro";

// Single-owner auth for /admin: the password lives in ADMIN_PASSWORD, and a
// successful login sets a stateless HMAC-signed cookie (no session store
// needed on serverless). ADMIN_SESSION_SECRET can rotate sessions
// independently of the password; it falls back to the password itself.

export const ADMIN_COOKIE = "ww_admin";
const SESSION_DAYS = 30;

function sessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD;
  return secret || null;
}

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

function sign(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function checkPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !password) return false;
  return safeEqual(password, expected);
}

export function createSessionToken(): string | null {
  const secret = sessionSecret();
  if (!secret) return null;
  const expires = String(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  return `${expires}.${sign(expires, secret)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  const secret = sessionSecret();
  if (!secret || !token) return false;
  const dot = token.lastIndexOf(".");
  if (dot < 1) return false;
  const expires = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
  return safeEqual(signature, sign(expires, secret));
}

export function setSessionCookie(cookies: AstroCookies): boolean {
  const token = createSessionToken();
  if (!token) return false;
  cookies.set(ADMIN_COOKIE, token, {
    path: "/admin",
    httpOnly: true,
    sameSite: "lax",
    secure: import.meta.env.PROD,
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return true;
}

export function clearSessionCookie(cookies: AstroCookies) {
  cookies.delete(ADMIN_COOKIE, { path: "/admin" });
}

export function isAdmin(cookies: AstroCookies): boolean {
  return verifySessionToken(cookies.get(ADMIN_COOKIE)?.value);
}
