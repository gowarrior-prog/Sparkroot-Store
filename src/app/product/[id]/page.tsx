import React, { Suspense } from "react";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import ProductDetailLoading from "@/app/product/[id]/loading";
import {
  getCachedProductByIdOrSlug,
  getCachedProducts,
} from "@/lib/productQueries";

async function ProductDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, relatedResult] = await Promise.all([
    getCachedProductByIdOrSlug(id).catch(() => null),
    getCachedProducts({ page: 1, limit: 8, view: "card" }).catch(() => ({
      products: [],
    })),
  ]);

  return (
    <ProductDetailClient
      initialProduct={product}
      initialRelated={relatedResult.products}
    />
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ProductDetailLoading />}>
      <ProductDetailLoader params={params} />
    </Suspense>
  );
}
