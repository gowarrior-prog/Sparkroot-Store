import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging, type Messaging } from "firebase-admin/messaging";
import { prisma } from "@/lib/prisma";

/** Every device that turns notifications on is subscribed to this topic. */
export const PUSH_TOPIC = "store-updates";

/** Returns null when the service account variables are not set. */
export function getPushMessaging(): Messaging | null {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  // Hosting dashboards store the key on one line with literal "\n"
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) return null;

  const app =
    getApps()[0] ??
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });
  return getMessaging(app);
}

export interface PushMessage {
  title: string;
  body: string;
  /** Page on this site to open when the notification is clicked. */
  url: string;
}

/** An account, a guest's browser, or both. */
export interface PushOwner {
  userId: string | null;
  guestTokenHash: string | null;
}

/**
 * Sends straight to every device of the given owners, once per device. Never
 * throws: a failed notification must not fail the order or message behind it.
 */
export async function pushToOwners(owners: PushOwner[], message: PushMessage) {
  try {
    const messaging = getPushMessaging();
    const userIds = owners.flatMap((o) => o.userId ?? []);
    const guestHashes = owners.flatMap((o) => o.guestTokenHash ?? []);
    if (!messaging || userIds.length + guestHashes.length === 0) return;
    const devices = await prisma.pushDevice.findMany({
      where: {
        OR: [
          { userId: { in: userIds } },
          { guestTokenHash: { in: guestHashes } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: 500, // Firebase's limit for one call
      select: { token: true },
    });
    if (devices.length === 0) return;

    const { responses } = await messaging.sendEachForMulticast({
      tokens: devices.map((d) => d.token),
      // Data-only, so public/sw.js is the single place that shows it.
      data: { ...message },
      webpush: { headers: { Urgency: "high", TTL: "86400" } },
    });

    const goneTokens: string[] = [];
    responses.forEach((r, i) => {
      if (!r.error) return;
      if (r.error.code === "messaging/registration-token-not-registered") {
        goneTokens.push(devices[i].token);
      } else {
        console.error("Push to device failed:", r.error);
      }
    });
    if (goneTokens.length > 0) {
      await prisma.pushDevice.deleteMany({
        where: { token: { in: goneTokens } },
      });
    }
  } catch (error) {
    console.error("Push to owners error:", error);
  }
}
