import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authGuard";
import {
  CATEGORIES_CACHE_TAG,
  getCachedCategories,
  PRODUCTS_CACHE_TAG,
} from "@/lib/productQueries";
import { categorySchema } from "@/lib/schemas";

export async function GET() {
  try {
    const categories = await getCachedCategories();
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("GET /api/categories error:", error);
    return NextResponse.json(
      { error: "Failed to load categories" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const body = await req.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid category data", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const category = await prisma.category.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        tint: `color-mix(in srgb, ${data.tint} 22%, var(--tile))`,
        darkTint: `color-mix(in srgb, ${data.tint} 22%, var(--tile))`,
        iconKey: data.slug,
      },
    });
    revalidateTag(CATEGORIES_CACHE_TAG, "max");
    revalidateTag(PRODUCTS_CACHE_TAG, "max");
    revalidatePath("/shop");
    revalidatePath("/");
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error("POST /api/categories error:", error);
    return NextResponse.json(
      { error: "Failed to create category" },
      { status: 500 }
    );
  }
}
