import React, { Suspense } from "react";
import { WishlistClient } from "@/components/WishlistClient";
import { getCachedProducts } from "@/lib/productQueries";

async function WishlistLoader() {
  const { products } = await getCachedProducts({
    page: 1,
    limit: 60,
    view: "card",
  }).catch(() => ({ products: [] }));

  return <WishlistClient initialProducts={products} />;
}

export default function WishlistPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg" />}>
      <WishlistLoader />
    </Suspense>
  );
}
