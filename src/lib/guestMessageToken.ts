import crypto from "crypto";

export const GUEST_MSG_COOKIE = "sr_guest_msg";
const GUEST_MSG_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function createGuestMessageToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashGuestMessageToken(token: string): string {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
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
