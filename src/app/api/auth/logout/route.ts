import { NextResponse } from "next/server";
import { AUTH_LOCK_COOKIE, SESSION_COOKIE } from "@/lib/authSession";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete(AUTH_LOCK_COOKIE);
  return res;
}
