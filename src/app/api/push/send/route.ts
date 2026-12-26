import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/authGuard";
import { getPushMessaging, PUSH_TOPIC } from "@/lib/firebaseAdmin";
import { pushNotificationSchema } from "@/lib/schemas";

export async function POST(req: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const parsed = pushNotificationSchema.safeParse(
      await req.json().catch(() => null)
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid notification" },
        { status: 400 }
      );
    }

    const messaging = getPushMessaging();
    if (!messaging) {
      return NextResponse.json(
        { error: "Firebase is not set up. Add the FIREBASE_* variables." },
        { status: 503 }
      );
    }

    // Data-only, so public/sw.js is the single place that shows it.
    await messaging.send({
      topic: PUSH_TOPIC,
      data: parsed.data,
      webpush: { headers: { Urgency: "high", TTL: "86400" } },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/push/send error:", error);
    return NextResponse.json(
      { error: "Failed to send notification" },
      { status: 500 }
    );
  }
}
