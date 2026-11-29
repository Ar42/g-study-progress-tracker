import { bearer, canAccessSheet, reply, settings, verifySession } from "../lib/auth.mjs";

/**
 * The only way the app reaches the Google Sheet when server auth is on.
 *   GET  ?sheet=NAME            → Code.gs read
 *   POST { action, sheetName, payload, … } → Code.gs write
 * Every request needs a valid session; a shared session may only touch the
 * Shared Drive tab. The Apps Script URL and key never leave the server.
 */
export async function handler(event) {
  const s = settings();
  if (!s.secret || !s.scriptUrl) return reply(500, { status: "error", message: "The sheet proxy isn't configured (AUTH_SECRET, APPS_SCRIPT_URL)." });

  const session = verifySession(bearer(event.headers), s.secret);
  if (!session) return reply(401, { status: "error", message: "Your session has expired. Please sign in again." });

  try {
    if (event.httpMethod === "GET") {
      const sheet = String((event.queryStringParameters || {}).sheet || "");
      if (!sheet) return reply(400, { status: "error", message: "Missing sheet" });
      if (!canAccessSheet(session.role, sheet)) return reply(403, { status: "error", message: "Not allowed." });
      const url = new URL(s.scriptUrl);
      url.searchParams.set("action", "read");
      url.searchParams.set("sheet", sheet);
      if (s.scriptKey) url.searchParams.set("key", s.scriptKey);
      const res = await fetch(url, { redirect: "follow", headers: { "Cache-Control": "no-cache" } });
      return reply(200, await res.text());
    }

    if (event.httpMethod === "POST") {
      let request;
      try {
        request = JSON.parse(event.body || "{}");
      } catch {
        return reply(400, { status: "error", message: "Bad request" });
      }
      const payload = request.payload || {};
      // Resolve the target tab EXACTLY like Code.gs does, so it can't be sidestepped.
      const domain = request.domain || payload.domain || "BCS";
      const target = request.sheetName || (domain === "IT" ? "IT" : "Sheet1");
      if (!canAccessSheet(session.role, target)) return reply(403, { status: "error", message: "Not allowed." });

      const res = await fetch(s.scriptUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ ...request, key: s.scriptKey || undefined }),
        redirect: "follow",
      });
      return reply(200, await res.text());
    }

    return reply(405, { status: "error", message: "Method not allowed" });
  } catch (e) {
    return reply(502, { status: "error", message: `Couldn't reach Google Apps Script: ${e instanceof Error ? e.message : e}` });
  }
}
