import crypto from "crypto";
import { cookies } from "next/headers";

export const GUEST_MSG_COOKIE = "sr_guest_msg";
const GUEST_MSG_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function createGuestMessageToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashGuestMessageToken(token: string): string {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

export async function getGuestToken(): Promise<string | null> {
  return (await cookies()).get(GUEST_MSG_COOKIE)?.value?.trim() || null;
}

/** Identifies a visitor who wrote to us or ordered from this browser. */
export async function getGuestTokenHash(): Promise<string | null> {
  const token = await getGuestToken();
  return token ? hashGuestMessageToken(token) : null;
}

export function guestMessageCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: GUEST_MSG_MAX_AGE,
  };
}
