import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authGuard";
import {
  getCachedProducts,
  mapFullProduct,
  PRODUCTS_CACHE_TAG,
} from "@/lib/productQueries";
import { productSchema } from "@/lib/schemas";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { sanitizeImageSrc } from "@/lib/security/url";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get("page") || "1");
    const limitParam = searchParams.get("limit");
    const limit = limitParam ? Number(limitParam) : 16;
    const cat = searchParams.get("cat") || undefined;
    const q = searchParams.get("q") || undefined;
    const sortRaw = searchParams.get("sort");
    const sort =
      sortRaw === "low" || sortRaw === "high" || sortRaw === "az"
        ? sortRaw
        : "featured";
    const view = searchParams.get("view") === "card" ? "card" : "full";

    const t0 = performance.now();
    const result = await getCachedProducts({
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 16,
      cat,
      q,
      sort,
      view,
    });
    const dur = (performance.now() - t0).toFixed(1);
    return NextResponse.json(result, {
      headers: { "Server-Timing": `products;dur=${dur}` },
    });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to load products from database" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product data", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const safeName = sanitizePlainText(data.name, 120);
    const safeCategory = sanitizePlainText(data.category, 60);
    const safeDesc = sanitizePlainText(data.description, 2000);
    const safeTag = data.tag ? sanitizePlainText(data.tag, 24) : null;
    const safeImages = (data.images ?? [])
      .map((u) => sanitizeImageSrc(u))
      .filter((u): u is string => u !== null);
    const safeColors = (data.colors ?? []).map((c) => ({
      name: sanitizePlainText(c.name, 40),
      hex: c.hex,
    }));
    const safeSizes = (data.sizes ?? []).map((s) => sanitizePlainText(s, 30));

    const categorySlug = safeCategory
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const category = await prisma.category.upsert({
      where: { slug: categorySlug },
      update: {},
      create: {
        slug: categorySlug,
        name: safeCategory,
        description: `${safeCategory} collection`,
        tint: "#EEEEEA",
        darkTint: "#16181D",
        iconKey: categorySlug,
      },
    });

    const baseSlug = safeName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`;

    const created = await prisma.product.create({
      data: {
        slug: uniqueSlug,
        name: safeName,
        category: { connect: { id: category.id } },
        price: Math.round(data.price),
        compareAtPrice:
          data.compareAtPrice && data.compareAtPrice > 0
            ? Math.round(data.compareAtPrice)
            : null,
        tag: safeTag,
        isNewArrival: true,
        isBestSeller: false,
        tileBg: "#EEEEEA",
        darkTileBg: "#16181D",
        svgKey: sanitizePlainText(data.svgKey, 60),
        images: safeImages,
        colors: safeColors,
        sizes: safeSizes,
        description: safeDesc,
        stock: data.stock,
      },
      include: { category: { select: { name: true, slug: true } } },
    });

    revalidateTag(PRODUCTS_CACHE_TAG, "max");
    revalidatePath("/shop");
    revalidatePath("/");

    return NextResponse.json({ product: mapFullProduct(created) }, { status: 201 });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
