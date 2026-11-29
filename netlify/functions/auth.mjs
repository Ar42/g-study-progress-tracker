import { reply, safeEqual, settings, signSession } from "../lib/auth.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** POST { username, password } → { token, role, exp }. Checked here, never in the browser. */
export async function handler(event) {
  if (event.httpMethod !== "POST") return reply(405, { error: "Method not allowed" });
  const s = settings();
  if (!s.secret || !s.ownerUser || !s.ownerPass) {
    return reply(500, { error: "Sign-in isn't configured on the server (AUTH_USERNAME, AUTH_PASSWORD, AUTH_SECRET)." });
  }

  let username = "";
  let password = "";
  try {
    const body = JSON.parse(event.body || "{}");
    username = String(body.username || "").trim();
    password = String(body.password || "");
  } catch {
    return reply(400, { error: "Bad request" });
  }

  // Check both logins every time (no shortcut), so timing doesn't reveal which one matched.
  const isOwner = safeEqual(username, s.ownerUser) & safeEqual(password, s.ownerPass);
  const sharedConfigured = Boolean(s.sharedUser && s.sharedPass);
  const isShared = sharedConfigured && safeEqual(username, s.sharedUser) & safeEqual(password, s.sharedPass);

  if (isOwner) return reply(200, signSession("owner", s.secret));
  if (isShared) return reply(200, signSession("shared", s.secret));

  await sleep(600); // slow down guessing
  return reply(401, { error: "That username and password don't match." });
}
