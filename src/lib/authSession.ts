import crypto from "crypto";

export const SESSION_COOKIE = "sr_session";
export const AUTH_LOCK_COOKIE = "sr_auth_lock";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface SessionTokenPayload {
  userId: string;
  role: "ADMIN" | "CLIENT";
  sid?: string;
  exp: number;
}

const globalForAuth = globalThis as unknown as {
  ephemeralAuthSecret?: string;
};

function getSecret(): string {
  // Never fall back to a NEXT_PUBLIC_ value: anyone could forge sessions with it
  const configured =
    process.env.AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (configured) return configured;

  if (!globalForAuth.ephemeralAuthSecret) {
    globalForAuth.ephemeralAuthSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForAuth.ephemeralAuthSecret;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function signSessionToken(input: {
  userId: string;
  role: "ADMIN" | "CLIENT";
  sid?: string;
}): string {
  const payloadObj: SessionTokenPayload = {
    userId: input.userId,
    role: input.role,
    ...(input.sid ? { sid: input.sid } : {}),
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const payload = Buffer.from(JSON.stringify(payloadObj), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined
): SessionTokenPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as Partial<SessionTokenPayload>;
    if (
      !parsed?.userId ||
      (parsed.role !== "ADMIN" && parsed.role !== "CLIENT") ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return {
      userId: parsed.userId,
      role: parsed.role,
      ...(typeof parsed.sid === "string" && parsed.sid.length > 0
        ? { sid: parsed.sid }
        : {}),
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}
