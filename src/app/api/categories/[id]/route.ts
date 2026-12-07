import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authGuard";
import {
  CATEGORIES_CACHE_TAG,
  PRODUCTS_CACHE_TAG,
} from "@/lib/productQueries";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    await prisma.category.delete({ where: { id } });
    revalidateTag(CATEGORIES_CACHE_TAG, "max");
    revalidateTag(PRODUCTS_CACHE_TAG, "max");
    revalidatePath("/shop");
    revalidatePath("/");
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/categories/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete category" },
      { status: 500 }
    );
  }
}
