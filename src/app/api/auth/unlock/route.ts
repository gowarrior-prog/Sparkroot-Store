import { NextResponse } from "next/server";
import { AUTH_LOCK_COOKIE } from "@/lib/authSession";

export async function POST() {
  const res = NextResponse.json({ unlocked: true });
  res.cookies.delete(AUTH_LOCK_COOKIE);
  return res;
}
