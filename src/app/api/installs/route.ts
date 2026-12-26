import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser, requireAdmin } from "@/lib/authGuard";
import { getGuestTokenHash } from "@/lib/guestMessageToken";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rateLimit";
import type { AppInstallReport } from "@/types/store";

const installSchema = z.object({
  /** Random, made by the browser. Never replaces another device's record. */
  deviceId: z.uuid(),
  platform: z.enum(["Android", "iPhone", "Computer"]),
});

const LIST_LIMIT = 200;

/** The installed app reports itself here at most once a day. */
export async function POST(req: Request) {
  const limited = rateLimit(req, "installs", 10, 600);
  if (limited) return limited;

  const parsed = installSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid install" }, { status: 400 });
  }
  const { deviceId, platform } = parsed.data;
  const user = await getAuthenticatedUser();
  const guestTokenHash = await getGuestTokenHash();

  try {
    await prisma.appInstall.upsert({
      where: { id: deviceId },
      create: { id: deviceId, platform, userId: user?.id, guestTokenHash },
      update: {
        lastOpenAt: new Date(),
        // Signing out does not make the device forget whose it is
        ...(user ? { userId: user.id } : {}),
        ...(guestTokenHash ? { guestTokenHash } : {}),
      },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/installs error:", error);
    return NextResponse.json(
      { error: "Failed to save install" },
      { status: 500 }
    );
  }
}

export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  try {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [byPlatform, activeThisWeek, rows] = await Promise.all([
      prisma.appInstall.groupBy({ by: ["platform"], _count: true }),
      prisma.appInstall.count({ where: { lastOpenAt: { gte: weekAgo } } }),
      prisma.appInstall.findMany({
        orderBy: { createdAt: "desc" },
        take: LIST_LIMIT,
        include: { user: { select: { name: true, email: true } } },
      }),
    ]);

    // Guests are known by the name on the last order from the same browser
    const hashes = rows.flatMap((r) =>
      !r.user && r.guestTokenHash ? r.guestTokenHash : []
    );
    const guestOrders = hashes.length
      ? await prisma.order.findMany({
          where: { guestTokenHash: { in: hashes } },
          orderBy: { createdAt: "asc" },
          select: { guestTokenHash: true, customerName: true, phone: true },
        })
      : [];
    const guestByHash = new Map(guestOrders.map((o) => [o.guestTokenHash, o]));

    const report: AppInstallReport = {
      total: byPlatform.reduce((sum, p) => sum + p._count, 0),
      activeThisWeek,
      platforms: byPlatform.map((p) => ({ name: p.platform, count: p._count })),
      installs: rows.map((r) => {
        const guest = guestByHash.get(r.guestTokenHash);
        return {
          id: r.id,
          platform: r.platform,
          name: r.user?.name ?? guest?.customerName,
          contact: r.user?.email ?? guest?.phone,
          installedAt: r.createdAt.toISOString(),
          lastOpenAt: r.lastOpenAt.toISOString(),
        };
      }),
    };
    return NextResponse.json(report);
  } catch (error) {
    console.error("GET /api/installs error:", error);
    return NextResponse.json(
      { error: "Failed to load installs" },
      { status: 500 }
    );
  }
}
