import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  AUTH_LOCK_COOKIE,
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/authSession";
import { revokeAdminSession } from "@/lib/authGuard";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const payload = verifySessionToken(token);
  if (payload?.sid) {
    await revokeAdminSession(payload.sid).catch(() => {});
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete(AUTH_LOCK_COOKIE);
  return res;
}
