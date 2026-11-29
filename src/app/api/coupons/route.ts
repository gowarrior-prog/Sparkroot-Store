import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { couponSchema } from "@/lib/schemas";

export async function GET() {
  try {
    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ coupons });
  } catch (error) {
    console.error("GET /api/coupons error:", error);
    return NextResponse.json(
      { error: "Failed to load coupons" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = couponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid coupon data", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: parsed.data.code,
        discountPercent: parsed.data.discountPercent,
        minOrder: parsed.data.minOrder,
        active: parsed.data.active,
      },
    });
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (error) {
    console.error("POST /api/coupons error:", error);
    return NextResponse.json(
      { error: "Failed to create coupon" },
      { status: 500 }
    );
  }
}
