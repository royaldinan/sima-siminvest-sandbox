import crypto from "node:crypto";

const RATE_LIMIT_STORE = new Map<string, number[]>();
const ISSUED_NONCES = new Set<string>();

const DEFAULT_SIGNING_SECRET =
  process.env.SIMA_SANDBOX_HMAC_SECRET ||
  "sima-sandbox-simulation-only-hmac-key-2026";

export function checkRateLimit(
  key: string,
  maxRequests = 40,
  windowMs = 60_000
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const existing = RATE_LIMIT_STORE.get(key) ?? [];
  const active = existing.filter((ts) => ts > windowStart);

  if (active.length >= maxRequests) {
    const oldest = active[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    RATE_LIMIT_STORE.set(key, active);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  active.push(now);
  RATE_LIMIT_STORE.set(key, active);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - active.length),
    retryAfterSec: 0,
  };
}

export function maskPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 8) {
    return "+62 812-****-8821";
  }
  const suffix = digits.slice(-4);
  const prefix = digits.startsWith("62")
    ? `+62 ${digits.slice(2, 5)}`
    : `+62 ${digits.slice(1, 4)}`;
  return `${prefix}-****-${suffix}`;
}

export function stripSensitiveIdentifiers(input: string): string {
  // Mask accidental 16-digit NIK strings or raw long digit sequences
  return input.replace(/\b\d{12,16}\b/g, "[NIK_TERMASKING_SERVER]");
}

export interface SignedDeepLinkResult {
  url: string;
  token: string;
  nonce: string;
  expiresAtIso: string;
  ttlMinutes: number;
  algorithm: "HMAC-SHA256";
  antiIdorScope: string;
}

export function signOneTimeDeepLink(params: {
  scenarioId: string;
  sessionId: string;
  rmCode?: string;
}): SignedDeepLinkResult {
  const ttlMinutes = 15;
  const expMs = Date.now() + ttlMinutes * 60_000;
  const nonce = crypto.randomBytes(8).toString("hex");
  ISSUED_NONCES.add(nonce);

  const payload = JSON.stringify({
    scn: params.scenarioId,
    sid: params.sessionId.slice(0, 24),
    rm: params.rmCode || "NONE",
    exp: expMs,
    nce: nonce,
    mode: "SIMULATION",
  });

  const encodedPayload = Buffer.from(payload, "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", DEFAULT_SIGNING_SECRET)
    .update(encodedPayload)
    .digest("base64url")
    .slice(0, 24);

  const token = `${encodedPayload}.${signature}`;
  const baseUrl = "https://siminvestapp.onelink.me/AWTz/kuyinvest";
  const url = `${baseUrl}?sima_token=${encodeURIComponent(token)}&sim_mode=1`;

  return {
    url,
    token,
    nonce,
    expiresAtIso: new Date(expMs).toISOString(),
    ttlMinutes,
    algorithm: "HMAC-SHA256",
    antiIdorScope: `session:${params.sessionId.slice(0, 12)}`,
  };
}

export function verifySignedDeepLinkToken(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encodedPayload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", DEFAULT_SIGNING_SECRET)
    .update(encodedPayload)
    .digest("base64url")
    .slice(0, 24);

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "local";
  }
  return headers.get("x-real-ip") || "local";
}
