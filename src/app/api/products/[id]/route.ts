import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authGuard";
import { PRODUCTS_CACHE_TAG } from "@/lib/productQueries";
import { productSchema } from "@/lib/schemas";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { sanitizeImageSrc } from "@/lib/security/url";
import type { ProductColor } from "@/types/store";

function parseColors(raw: unknown): ProductColor[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (c): c is ProductColor =>
      typeof c === "object" &&
      c !== null &&
      typeof (c as ProductColor).name === "string" &&
      typeof (c as ProductColor).hex === "string"
  );
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const body = await req.json();
    const parsed = productSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product update", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;
    let categoryId: string | undefined;
    if (data.category) {
      const categorySlug = data.category
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const cat = await prisma.category.upsert({
        where: { slug: categorySlug },
        update: {},
        create: {
          slug: categorySlug,
          name: data.category,
          description: `${data.category} collection`,
          tint: "#EEEEEA",
          darkTint: "#16181D",
          iconKey: categorySlug,
        },
      });
      categoryId = cat.id;
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(data.name !== undefined
          ? { name: sanitizePlainText(data.name, 120) }
          : {}),
        ...(categoryId ? { category: { connect: { id: categoryId } } } : {}),
        ...(data.price !== undefined ? { price: Math.round(data.price) } : {}),
        ...(data.compareAtPrice !== undefined
          ? {
              compareAtPrice:
                data.compareAtPrice > 0 ? Math.round(data.compareAtPrice) : null,
            }
          : {}),
        ...(data.tag !== undefined
          ? { tag: data.tag ? sanitizePlainText(data.tag, 24) : null }
          : {}),
        ...(data.stock !== undefined ? { stock: data.stock } : {}),
        ...(data.description !== undefined
          ? { description: sanitizePlainText(data.description, 2000) }
          : {}),
        ...(data.svgKey !== undefined
          ? { svgKey: sanitizePlainText(data.svgKey, 60) }
          : {}),
        ...(data.images !== undefined
          ? {
              images: data.images
                .map((u) => sanitizeImageSrc(u))
                .filter((u): u is string => u !== null),
            }
          : {}),
        ...(data.colors !== undefined
          ? {
              colors: data.colors.map((c) => ({
                name: sanitizePlainText(c.name, 40),
                hex: c.hex,
              })),
            }
          : {}),
        ...(data.sizes !== undefined
          ? { sizes: data.sizes.map((s) => sanitizePlainText(s, 30)) }
          : {}),
      },
      include: { category: { select: { name: true, slug: true } } },
    });

    revalidateTag(PRODUCTS_CACHE_TAG, "max");
    revalidatePath("/shop");
    revalidatePath("/");

    return NextResponse.json({
      product: {
        id: updated.id,
        slug: updated.slug,
        name: updated.name,
        category: updated.category.name,
        categorySlug: updated.category.slug,
        price: updated.price,
        compareAtPrice: updated.compareAtPrice ?? undefined,
        tag: updated.tag ?? undefined,
        isNewArrival: updated.isNewArrival,
        isBestSeller: updated.isBestSeller,
        tileBg: updated.tileBg,
        darkTileBg: updated.darkTileBg,
        svgKey: updated.svgKey,
        images: updated.images ?? [],
        colors: parseColors(updated.colors),
        sizes: updated.sizes ?? [],
        description: updated.description,
        stock: updated.stock,
      },
    });
  } catch (error) {
    console.error("PATCH /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    // Order lines point at the product, so deleting it would erase order history
    const orderLines = await prisma.orderItem.count({
      where: { productId: id },
    });
    if (orderLines > 0) {
      return NextResponse.json(
        {
          error:
            "This product is part of past orders, so it cannot be deleted. Set its stock to 0 to stop selling it.",
        },
        { status: 409 }
      );
    }
    await prisma.product.delete({ where: { id } });
    revalidateTag(PRODUCTS_CACHE_TAG, "max");
    revalidatePath("/shop");
    revalidatePath("/");
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}
