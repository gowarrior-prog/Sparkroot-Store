import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authGuard";

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const users = await prisma.user.findMany({
      include: { orders: { select: { total: true } } },
      orderBy: { createdAt: "desc" },
    });
    const customers = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      ordersCount: u.orders.length,
      totalSpent: u.orders.reduce((sum, o) => sum + o.total, 0),
      joinedAt: u.createdAt.toISOString().split("T")[0],
    }));
    return NextResponse.json({ customers });
  } catch (error) {
    console.error("GET /api/auth error:", error);
    return NextResponse.json(
      { error: "Failed to load customers" },
      { status: 500 }
    );
  }
}
