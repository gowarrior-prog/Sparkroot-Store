import React, { Suspense } from "react";
import { HomeClient } from "@/components/HomeClient";
import {
  getCachedCategories,
  getCachedProducts,
} from "@/lib/productQueries";

async function HomeServerLoader() {
  const [productsResult, categories] = await Promise.all([
    getCachedProducts({ page: 1, limit: 24, view: "card" }).catch(() => ({
      products: [],
    })),
    getCachedCategories().catch(() => []),
  ]);

  return (
    <HomeClient
      initialProducts={productsResult.products}
      initialCategories={categories}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg" />}>
      <HomeServerLoader />
    </Suspense>
  );
}
