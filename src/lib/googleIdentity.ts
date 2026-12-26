import type { User } from "@supabase/supabase-js";

/**
 * True only when this session came from an OAuth sign-in and Google vouches for
 * the email. Anyone can create a Supabase email/password user with the public
 * key, so an email address on its own does not prove who the person is.
 *
 * The caller must have had Supabase verify the token first.
 */
export function isVerifiedGoogleSession(
  user: User,
  accessToken: string
): boolean {
  const email = user.email?.trim().toLowerCase();
  if (!email) return false;

  const hasGoogleEmail = user.identities?.some(
    (identity) =>
      identity.provider === "google" &&
      String(identity.identity_data?.email ?? "").trim().toLowerCase() === email
  );
  if (!hasGoogleEmail) return false;

  try {
    const claims = JSON.parse(
      Buffer.from(accessToken.split(".")[1] ?? "", "base64url").toString("utf8")
    ) as { amr?: Array<string | { method?: string }> };
    return Boolean(
      claims.amr?.some(
        (entry) =>
          (typeof entry === "string" ? entry : entry.method) === "oauth"
      )
    );
  } catch {
    return false;
  }
}
