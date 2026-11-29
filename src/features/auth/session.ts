import { AUTH_COOKIE, AUTH_MAX_AGE_SECONDS } from "../../config/constants";
import { env } from "../../config/env";

/** owner = you (everything); shared = your friend (Shared Drive only). */
export type Role = "owner" | "shared";

interface ServerSession {
  readonly token: string;
  readonly role: Role;
  readonly exp: number;
}

const SESSION_KEY = "gst.session";

function readServerSession(): ServerSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as ServerSession;
    if (!s.token || (s.role !== "owner" && s.role !== "shared") || s.exp < Date.now()) return null;
    return s;
  } catch {
    return null;
  }
}

const hasLegacyCookie = () => document.cookie.split(";").some((c) => c.trim() === `${AUTH_COOKIE}=true`);

/**
 * With server auth (VITE_SERVER_AUTH=true) the server checks the password and
 * signs a session; the sheet proxy refuses requests without a valid one.
 * Without it, this is the old client-side gate (credentials in the bundle).
 */
export function isAuthenticated(): boolean {
  return env.serverAuth ? readServerSession() !== null : hasLegacyCookie();
}

export function currentRole(): Role | null {
  if (env.serverAuth) return readServerSession()?.role ?? null;
  return hasLegacyCookie() ? "owner" : null;
}

/** Bearer token for the sheet proxy (server auth only). */
export function sessionToken(): string | null {
  return env.serverAuth ? (readServerSession()?.token ?? null) : null;
}

export type LoginResult = { ok: true; role: Role } | { ok: false; error: string };

export async function login(username: string, password: string): Promise<LoginResult> {
  if (env.serverAuth) {
    try {
      const res = await fetch("/.netlify/functions/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const json = (await res.json().catch(() => ({}))) as Partial<ServerSession> & { error?: string };
      if (!res.ok || !json.token || !json.role || !json.exp) {
        return { ok: false, error: json.error || "That username and password don't match." };
      }
      localStorage.setItem(SESSION_KEY, JSON.stringify({ token: json.token, role: json.role, exp: json.exp }));
      return { ok: true, role: json.role };
    } catch {
      return { ok: false, error: "Couldn't reach the server. Check your connection and try again." };
    }
  }

  if (username.trim() !== env.authUsername || password !== env.authPassword) {
    return { ok: false, error: "That username and password don't match." };
  }
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${AUTH_COOKIE}=true; max-age=${AUTH_MAX_AGE_SECONDS}; path=/; SameSite=Strict${secure}`;
  return { ok: true, role: "owner" };
}

export function logout(): void {
  document.cookie = `${AUTH_COOKIE}=; max-age=0; path=/`;
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

/** Where each role lands after signing in. */
export const homeFor = (role: Role) => (role === "shared" ? "/shared-drive" : "/");
