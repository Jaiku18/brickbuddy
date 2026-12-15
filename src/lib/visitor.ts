/**
 * Each browser gets its own anonymous visitor id, kept in a cookie, so on a public deploy
 * visitors never see each other's chats. There's no sign-in: clearing cookies starts fresh.
 */
const COOKIE = "bb_vid";
const ID = /^[a-f0-9-]{36}$/;

function readCookie(req: Request): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(/;\s*/)) {
    const [name, ...rest] = part.split("=");
    if (name === COOKIE) {
      const value = decodeURIComponent(rest.join("="));
      return ID.test(value) ? value : null;
    }
  }
  return null;
}

/** The OpenUI user id for this browser: "visitor-<id>". */
export function visitorUserId(id: string) {
  return `visitor-${id}`;
}

/** The visitor's id, and a Set-Cookie header when the browser didn't have one yet. */
export function getVisitor(req: Request): { id: string; setCookie: string | null } {
  const existing = readCookie(req);
  if (existing) return { id: existing, setCookie: null };
  const id = crypto.randomUUID();
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return {
    id,
    setCookie: `${COOKIE}=${id}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`,
  };
}

/** The visitor's id from the cookie, or null when the browser has none yet. */
export function existingVisitor(req: Request): string | null {
  return readCookie(req);
}
