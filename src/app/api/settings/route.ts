import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authGuard";
import { settingsSchema } from "@/lib/schemas";
import { setSiteBlankCache } from "@/lib/siteStatus";

export async function GET() {
  try {
    const settings = await prisma.storeSettings.findUnique({
      where: { id: "default" },
    });
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json(
      { error: "Failed to load settings" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const body = await req.json();
    const parsed = settingsSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid settings", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const settings = await prisma.storeSettings.upsert({
      where: { id: "default" },
      update: d,
      create: {
        id: "default",
        storeName: d.storeName ?? "SparkRoot",
        tagline: d.tagline ?? "Everything Store",
        freeDeliveryThreshold: d.freeDeliveryThreshold ?? 3000,
        deliveryFee: d.deliveryFee ?? 250,
        supportEmail: d.supportEmail ?? "hello@sparkroot.pk",
        supportPhone: d.supportPhone ?? "+92 300 0000000",
        address: d.address ?? "Lahore, Pakistan",
        codEnabled: d.codEnabled ?? true,
        siteBlank: d.siteBlank ?? false,
      },
    });
    setSiteBlankCache(settings.siteBlank);
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("PATCH /api/settings error:", error);
    return NextResponse.json(
      { error: "Failed to save settings" },
      { status: 500 }
    );
  }
}
