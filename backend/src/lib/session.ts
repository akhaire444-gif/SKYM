import crypto from "node:crypto";

export const CUSTOMER_COOKIE_NAME = "skym_web_session";
export const ADMIN_COOKIE_NAME = "skym_admin_session";
export const CSRF_COOKIE_NAME = "skym_csrf";

export const CUSTOMER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const ADMIN_IDLE_TIMEOUT_MS = 8 * 60 * 60 * 1000; // 8 hours

export interface SessionTokenPayload {
  sub: string;
  role: "CUSTOMER" | "ADMIN";
  name: string;
  email: string;
  iat: number;
  lastActive: number;
  exp: number;
}

function sign(data: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(data).digest("base64url");
}

export function createSessionToken(
  user: { id: string; role: "CUSTOMER" | "ADMIN"; name: string; email: string },
  secret: string,
  ttlMs: number
): string {
  const now = Date.now();
  const payload: SessionTokenPayload = {
    sub: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    iat: now,
    lastActive: now,
    exp: now + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = sign(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined,
  secret: string,
  expectedRole: "CUSTOMER" | "ADMIN",
  idleTimeoutMs?: number
): SessionTokenPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = sign(encoded, secret);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SessionTokenPayload;
    if (!payload?.sub || payload.role !== expectedRole) return null;
    const now = Date.now();
    if (typeof payload.exp !== "number" || payload.exp <= now) return null;
    if (
      idleTimeoutMs &&
      (typeof payload.lastActive !== "number" || now - payload.lastActive > idleTimeoutMs)
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function refreshAdminSessionToken(
  payload: SessionTokenPayload,
  secret: string
): string {
  const now = Date.now();
  const next: SessionTokenPayload = {
    ...payload,
    lastActive: now,
    exp: now + ADMIN_IDLE_TIMEOUT_MS,
  };
  const encoded = Buffer.from(JSON.stringify(next), "utf-8").toString("base64url");
  const sig = sign(encoded, secret);
  return `${encoded}.${sig}`;
}

export function createSignedFileUrl(
  filePath: string,
  secret: string,
  ttlSeconds = 300
): string {
  const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
  const data = `${filePath}:${expires}`;
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${filePath}?expires=${expires}&token=${encodeURIComponent(sig)}`;
}

export function verifySignedFileToken(
  filePath: string,
  expiresRaw: string | undefined,
  token: string | undefined,
  secret: string
): boolean {
  if (!expiresRaw || !token) return false;
  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${filePath}:${expires}`)
    .digest("base64url");
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
