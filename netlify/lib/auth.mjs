/**
 * Server-side auth shared by the Netlify functions. Everything secret lives in
 * SERVER-ONLY env vars (no VITE_ prefix), so none of it ends up in the website's
 * JavaScript:
 *
 *   AUTH_USERNAME / AUTH_PASSWORD      your login (full access)
 *   SHARED_USERNAME / SHARED_PASSWORD  your friend's login (Shared Drive only)
 *   AUTH_SECRET                        long random string used to sign sessions
 *   APPS_SCRIPT_URL                    the /exec URL of Code.gs
 *   APPS_SCRIPT_KEY                    same value as the PROXY_KEY script property
 */
import crypto from "node:crypto";

const SESSION_DAYS = 7;

/** Tabs a shared (friend) session may read or write. Everything else is refused. */
export const SHARED_TABS = new Set(["Shared Drive"]);

const env = (k) => (process.env[k] || "").trim();

export function settings() {
  return {
    ownerUser: env("AUTH_USERNAME"),
    ownerPass: env("AUTH_PASSWORD"),
    sharedUser: env("SHARED_USERNAME"),
    sharedPass: env("SHARED_PASSWORD"),
    secret: env("AUTH_SECRET"),
    scriptUrl: env("APPS_SCRIPT_URL"),
    scriptKey: env("APPS_SCRIPT_KEY"),
  };
}

/** Constant-time string comparison (no early exit that leaks length/prefix timing). */
export function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb) && String(a).length === String(b).length;
}

const b64url = (buf) => Buffer.from(buf).toString("base64url");
const hmac = (secret, data) => crypto.createHmac("sha256", secret).update(data).digest("base64url");

export function signSession(role, secret) {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const body = b64url(JSON.stringify({ role, exp }));
  return { token: `${body}.${hmac(secret, body)}`, role, exp };
}

/** Returns { role } for a valid, unexpired token, else null. */
export function verifySession(token, secret) {
  if (!token || !secret) return null;
  const [body, sig] = String(token).split(".");
  if (!body || !sig || !safeEqual(sig, hmac(secret, body))) return null;
  try {
    const { role, exp } = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if ((role !== "owner" && role !== "shared") || typeof exp !== "number" || exp < Date.now()) return null;
    return { role };
  } catch {
    return null;
  }
}

export function canAccessSheet(role, sheetName) {
  return role === "owner" || SHARED_TABS.has(String(sheetName));
}

export function bearer(headers = {}) {
  const raw = headers.authorization || headers.Authorization || "";
  return raw.startsWith("Bearer ") ? raw.slice(7).trim() : "";
}

export function reply(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  };
}
