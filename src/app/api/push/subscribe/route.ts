import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/authGuard";
import { getPushMessaging, PUSH_TOPIC } from "@/lib/firebaseAdmin";
import { getGuestTokenHash } from "@/lib/guestMessageToken";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rateLimit";

const subscriptionSchema = z.object({
  token: z.string().trim().min(20).max(4096),
  /** The account the browser believes is signed in. */
  userId: z.string().max(64).nullish(),
});

async function changeSubscription(req: Request, subscribe: boolean) {
  const limited = rateLimit(req, "push-subscribe", 20, 600);
  if (limited) return limited;

  const parsed = subscriptionSchema.safeParse(
    await req.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid token" }, { status: 400 });
  }
  const { token, userId } = parsed.data;

  try {
    const messaging = getPushMessaging();
    if (!messaging) {
      return NextResponse.json(
        { error: "Notifications are not set up yet" },
        { status: 503 }
      );
    }

    // Order news is private, so the session decides the account. The browser's
    // own claim must match too: right after sign-out the old cookie may linger.
    const sessionUser =
      subscribe && userId ? await getAuthenticatedUser() : null;
    const linkedUserId =
      sessionUser && sessionUser.id === userId ? sessionUser.id : null;

    // Unlink first: a signed-out device must stop even if Firebase is down
    if (!linkedUserId) {
      await prisma.pushDevice.deleteMany({ where: { token } });
    }

    const result = subscribe
      ? await messaging.subscribeToTopic(token, PUSH_TOPIC)
      : await messaging.unsubscribeFromTopic(token, PUSH_TOPIC);
    if (result.failureCount > 0) {
      console.error("Push subscription failed:", result.errors[0]?.error);
      return NextResponse.json(
        { error: "Could not update notifications" },
        { status: 502 }
      );
    }
    // Saved only after Firebase accepted the token, so fakes are never stored
    const guestTokenHash = subscribe ? await getGuestTokenHash() : null;
    if (linkedUserId || guestTokenHash) {
      const owner = { userId: linkedUserId, guestTokenHash };
      await prisma.pushDevice.upsert({
        where: { token },
        create: { token, ...owner },
        update: owner,
      });
    }
    return NextResponse.json({ ok: true, userId: linkedUserId });
  } catch (error) {
    console.error("Push subscription error:", error);
    return NextResponse.json(
      { error: "Could not update notifications" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  return changeSubscription(req, true);
}

export async function DELETE(req: Request) {
  return changeSubscription(req, false);
}
