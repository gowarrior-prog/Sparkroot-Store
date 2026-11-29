"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PageHeader } from "@/components/PageHeader";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { useWishlistStore } from "@/store/wishlistStore";
import { useAdminStore } from "@/store/adminStore";
import type { Product } from "@/types/store";

interface WishlistClientProps {
  initialProducts: Product[];
}

export function WishlistClient({ initialProducts }: WishlistClientProps) {
  const [mounted, setMounted] = useState(false);
  const wishlistIds = useWishlistStore((s) => s.items);
  const clearWishlist = useWishlistStore((s) => s.clearWishlist);
  const storeProducts = useAdminStore((s) => s.products);
  const hydrateCatalog = useAdminStore((s) => s.hydrateCatalog);

  useEffect(() => {
    setMounted(true);
    hydrateCatalog(initialProducts);
  }, [hydrateCatalog, initialProducts]);

  const products = storeProducts.length > 0 ? storeProducts : initialProducts;

  const savedProducts = useMemo(() => {
    if (!mounted) return [];
    const idSet = new Set(wishlistIds);
    return products.filter((p) => idSet.has(p.id));
  }, [mounted, products, wishlistIds]);

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <Navbar />

      <main className="flex-1">
        <PageHeader
          title="Wishlist"
          subtitle="Keep track of products you love — no sign-in required."
          breadcrumbs={[{ label: "Home", href: "/" }, { label: "Wishlist" }]}
          rightText={
            mounted && savedProducts.length > 0
              ? `${savedProducts.length} saved`
              : undefined
          }
        />

        <section className="mx-auto max-w-[1200px] px-6 py-10 pb-20">
          {mounted && savedProducts.length > 0 && (
            <div className="mb-6 flex justify-end">
              <Button variant="outline" size="sm" onClick={clearWishlist}>
                Clear wishlist
              </Button>
            </div>
          )}
          {!mounted ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7 animate-pulse">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-3">
                  <div className="aspect-square w-full rounded-[24px] bg-tile" />
                  <div className="h-4 w-3/4 rounded-full bg-tile" />
                </div>
              ))}
            </div>
          ) : savedProducts.length === 0 ? (
            <div className="rounded-[28px] border border-line bg-card p-12 text-center max-w-lg mx-auto space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-tile text-fg">
                <Heart className="h-5 w-5" />
              </div>
              <h2 className="font-heading text-xl font-bold text-fg">
                Your wishlist is empty
              </h2>
              <p className="text-sm text-muted">
                Tap the heart icon on any product to save it here for later.
              </p>
              <Link href="/shop" className="inline-block pt-2">
                <Button>Browse shop</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7">
              {savedProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={idx < 4}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
