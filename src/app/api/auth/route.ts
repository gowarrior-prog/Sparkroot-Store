import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      include: { orders: { select: { total: true } } },
      orderBy: { createdAt: "desc" },
    });
    const customers = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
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

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const isAdmin = email.includes("admin");
    const name =
      String(body.name ?? "").trim() || email.split("@")[0] || "Customer";
    const phone = String(body.phone ?? "").trim() || "03000000000";

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        ...(body.name ? { name } : {}),
        ...(body.phone ? { phone } : {}),
      },
      create: {
        name,
        email,
        phone,
        role: isAdmin ? "ADMIN" : "CUSTOMER",
      },
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role === "ADMIN" ? ("admin" as const) : ("customer" as const),
      },
    });
  } catch (error) {
    console.error("POST /api/auth error:", error);
    return NextResponse.json(
      { error: "Failed to authenticate user" },
      { status: 500 }
    );
  }
}
