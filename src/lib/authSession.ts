import crypto from "crypto";
import type { User } from "@/types/store";

export const SESSION_COOKIE = "sr_session";
export const AUTH_LOCK_COOKIE = "sr_auth_lock";

const globalForAuth = globalThis as unknown as {
  ephemeralAuthSecret?: string;
};

function getSecret(): string {
  const configured =
    process.env.AUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (configured) return configured;

  if (!globalForAuth.ephemeralAuthSecret) {
    globalForAuth.ephemeralAuthSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForAuth.ephemeralAuthSecret;
}

export function signSessionUser(user: User): string {
  const payload = Buffer.from(JSON.stringify(user), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): User | null {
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
    ) as User;
    if (!parsed?.id || !parsed?.email) return null;
    return parsed;
  } catch {
    return null;
  }
}
