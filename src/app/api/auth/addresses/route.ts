import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/authGuard";
import { sanitizePlainText } from "@/lib/security/sanitize";

export interface SavedAddress {
  id: string;
  label: string;
  line: string;
  phone: string;
}

const addressInputSchema = z.object({
  label: z.string().trim().min(1, "Label is required").max(40),
  line: z.string().trim().min(5, "Address is required").max(300),
  phone: z
    .string()
    .trim()
    .regex(/^(\+92|0)?3\d{9}$/, "Enter a valid Pakistani mobile number"),
});

function parseAddresses(raw: unknown): SavedAddress[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is SavedAddress =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as SavedAddress).id === "string" &&
      typeof (item as SavedAddress).label === "string" &&
      typeof (item as SavedAddress).line === "string" &&
      typeof (item as SavedAddress).phone === "string"
  );
}

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.response) return auth.response;

    const dbUser = await prisma.user.findUnique({
      where: { id: auth.user.id },
      select: { addresses: true },
    });

    return NextResponse.json({
      addresses: parseAddresses(dbUser?.addresses),
    });
  } catch (error) {
    console.error("GET /api/auth/addresses error:", error);
    return NextResponse.json(
      { error: "Failed to load addresses" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAuth();
    if (auth.response) return auth.response;

    const body = await req.json().catch(() => null);
    const parsed = addressInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid address" },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: auth.user.id },
      select: { addresses: true },
    });

    const current = parseAddresses(dbUser?.addresses);
    const nextAddress: SavedAddress = {
      id: `addr-${Date.now()}`,
      label: sanitizePlainText(parsed.data.label, 40) || "Home",
      line: sanitizePlainText(parsed.data.line, 300),
      phone: sanitizePlainText(parsed.data.phone, 20),
    };

    const updated = [...current, nextAddress];
    await prisma.user.update({
      where: { id: auth.user.id },
      data: { addresses: updated as unknown as object },
    });

    return NextResponse.json({ addresses: updated }, { status: 201 });
  } catch (error) {
    console.error("POST /api/auth/addresses error:", error);
    return NextResponse.json(
      { error: "Failed to save address" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await requireAuth();
    if (auth.response) return auth.response;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "Address ID is required" },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: auth.user.id },
      select: { addresses: true },
    });

    const current = parseAddresses(dbUser?.addresses);
    const updated = current.filter((a) => a.id !== id);

    await prisma.user.update({
      where: { id: auth.user.id },
      data: { addresses: updated as unknown as object },
    });

    return NextResponse.json({ addresses: updated });
  } catch (error) {
    console.error("DELETE /api/auth/addresses error:", error);
    return NextResponse.json(
      { error: "Failed to remove address" },
      { status: 500 }
    );
  }
}
