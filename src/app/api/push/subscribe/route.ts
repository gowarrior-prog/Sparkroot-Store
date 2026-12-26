import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { z } from "zod";
import { getPushMessaging, PUSH_TOPIC } from "@/lib/firebaseAdmin";

const tokenSchema = z.object({ token: z.string().trim().min(20).max(4096) });

async function changeSubscription(
  req: Request,
  method: "subscribeToTopic" | "unsubscribeFromTopic"
) {
  const limited = rateLimit(req, "push-subscribe", 20, 600);
  if (limited) return limited;

  const parsed = tokenSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid token" }, { status: 400 });
  }

  try {
    const messaging = getPushMessaging();
    if (!messaging) {
      return NextResponse.json(
        { error: "Notifications are not set up yet" },
        { status: 503 }
      );
    }
    const result = await messaging[method](parsed.data.token, PUSH_TOPIC);
    if (result.failureCount > 0) {
      console.error(`Push ${method} failed:`, result.errors[0]?.error);
      return NextResponse.json(
        { error: "Could not update notifications" },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(`Push ${method} error:`, error);
    return NextResponse.json(
      { error: "Could not update notifications" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  return changeSubscription(req, "subscribeToTopic");
}

export async function DELETE(req: Request) {
  return changeSubscription(req, "unsubscribeFromTopic");
}
