import React, { Suspense } from "react";
import { ShopClient } from "@/components/ShopClient";
import ShopLoading from "@/app/shop/loading";
import {
  getCachedCategories,
  getCachedProducts,
} from "@/lib/productQueries";

async function ShopServerLoader() {
  const [productsResult, categories] = await Promise.all([
    getCachedProducts({ page: 1, limit: 48, view: "card" }).catch(() => ({
      products: [],
    })),
    getCachedCategories().catch(() => []),
  ]);

  return (
    <ShopClient
      initialProducts={productsResult.products}
      initialCategories={categories}
    />
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopLoading />}>
      <ShopServerLoader />
    </Suspense>
  );
}
