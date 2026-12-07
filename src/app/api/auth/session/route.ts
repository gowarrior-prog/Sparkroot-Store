import { NextResponse } from "next/server";
import { getAuthenticatedUser, toPublicSessionUser } from "@/lib/authGuard";

export async function GET() {
  const dbUser = await getAuthenticatedUser();
  return NextResponse.json({
    user: dbUser ? toPublicSessionUser(dbUser) : null,
  });
}
