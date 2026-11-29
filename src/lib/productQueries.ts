import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import type { Product, ProductColor } from "@/types/store";

export const PRODUCTS_CACHE_TAG = "products";
export const CATEGORIES_CACHE_TAG = "categories";

export const PRODUCT_CARD_SELECT = {
  id: true,
  slug: true,
  name: true,
  price: true,
  compareAtPrice: true,
  tag: true,
  isNewArrival: true,
  isBestSeller: true,
  tileBg: true,
  darkTileBg: true,
  svgKey: true,
  images: true,
  stock: true,
  category: {
    select: {
      name: true,
      slug: true,
    },
  },
} satisfies Prisma.ProductSelect;

export const PRODUCT_FULL_SELECT = {
  ...PRODUCT_CARD_SELECT,
  colors: true,
  sizes: true,
  description: true,
} satisfies Prisma.ProductSelect;

export function parseProductColors(raw: unknown): ProductColor[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (c): c is ProductColor =>
      typeof c === "object" &&
      c !== null &&
      typeof (c as ProductColor).name === "string" &&
      typeof (c as ProductColor).hex === "string"
  );
}

type CardRow = Prisma.ProductGetPayload<{ select: typeof PRODUCT_CARD_SELECT }>;
type FullRow = Prisma.ProductGetPayload<{ select: typeof PRODUCT_FULL_SELECT }>;

export function mapCardProduct(p: CardRow): Product {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category.name,
    categorySlug: p.category.slug,
    price: p.price,
    compareAtPrice: p.compareAtPrice ?? undefined,
    tag: p.tag ?? undefined,
    isNewArrival: p.isNewArrival,
    isBestSeller: p.isBestSeller,
    tileBg: p.tileBg,
    darkTileBg: p.darkTileBg,
    svgKey: p.svgKey,
    images: p.images && p.images.length > 0 ? [p.images[0]] : [],
    description: "",
    stock: p.stock,
  };
}

export function mapFullProduct(p: FullRow): Product {
  return {
    ...mapCardProduct(p),
    images: p.images ?? [],
    colors: parseProductColors(p.colors),
    sizes: p.sizes ?? [],
    description: p.description,
  };
}

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  cat?: string;
  q?: string;
  sort?: "featured" | "low" | "high" | "az";
  view?: "card" | "full";
}

async function queryProductsUncached(params: ProductQueryParams) {
  const t0 = performance.now();
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? 16));
  const skip = (page - 1) * limit;
  const cat = params.cat?.trim();
  const q = params.q?.trim();

  const where: Prisma.ProductWhereInput = {
    ...(cat && cat !== "all" ? { category: { slug: cat } } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { category: { name: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
  if (params.sort === "low") orderBy = { price: "asc" };
  else if (params.sort === "high") orderBy = { price: "desc" };
  else if (params.sort === "az") orderBy = { name: "asc" };

  if (params.view === "card") {
    const [rows, total] = await Promise.all([
      prisma.product.findMany({
        where,
        select: PRODUCT_CARD_SELECT,
        orderBy,
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);
    console.info(
      `[perf] db.products.card (${rows.length} rows): ${(performance.now() - t0).toFixed(1)}ms`
    );
    return {
      products: rows.map(mapCardProduct),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: PRODUCT_FULL_SELECT,
      orderBy,
      skip,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);
  console.info(
    `[perf] db.products.full (${rows.length} rows): ${(performance.now() - t0).toFixed(1)}ms`
  );
  return {
    products: rows.map(mapFullProduct),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export const getCachedProducts = unstable_cache(
  async (params: ProductQueryParams) => queryProductsUncached(params),
  ["products-list-v1"],
  {
    tags: [PRODUCTS_CACHE_TAG],
    revalidate: 60,
  }
);

export const getCachedProductByIdOrSlug = unstable_cache(
  async (idOrSlug: string): Promise<Product | null> => {
    const t0 = performance.now();
    const row = await prisma.product.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      select: PRODUCT_FULL_SELECT,
    });
    console.info(
      `[perf] db.product.detail (${idOrSlug}): ${(performance.now() - t0).toFixed(1)}ms`
    );
    return row ? mapFullProduct(row) : null;
  },
  ["product-detail-v1"],
  {
    tags: [PRODUCTS_CACHE_TAG],
    revalidate: 60,
  }
);

export const getCachedCategories = unstable_cache(
  async () => {
    const t0 = performance.now();
    const rows = await prisma.category.findMany({
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        tint: true,
        darkTint: true,
        iconKey: true,
      },
      orderBy: { createdAt: "asc" },
    });
    console.info(
      `[perf] db.categories.list (${rows.length} rows): ${(performance.now() - t0).toFixed(1)}ms`
    );
    return rows;
  },
  ["categories-list-v1"],
  {
    tags: [CATEGORIES_CACHE_TAG],
    revalidate: 300,
  }
);
