"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { ProductArt } from "@/components/ProductArt";
import { formatPKR } from "@/lib/format";
import { PRODUCT_BLUR_DATA_URL } from "@/lib/imageWebp";
import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { useThemeStore } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { sanitizeImageSrc } from "@/lib/security/url";
import type { Product } from "@/types/store";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
  className?: string;
  priority?: boolean;
}

export function ProductCard({
  product,
  className,
  priority = false,
}: ProductCardProps) {
  const [mounted, setMounted] = useState(false);
  const addItem = useCartStore((s) => s.addItem);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const theme = useThemeStore((s) => s.theme);
  const showToast = useToastStore((s) => s.showToast);

  useEffect(() => {
    setMounted(true);
  }, []);

  const wishlisted = mounted && wishlistItems.includes(product.id);
  const isDark = mounted && theme === "sparkroot-dark";
  const categoryTintMap: Record<string, string> = {
    watches: "color-mix(in srgb, #9AA3B2 22%, var(--tile))",
    women: "color-mix(in srgb, #F29BB5 22%, var(--tile))",
    men: "color-mix(in srgb, #7FA6E8 22%, var(--tile))",
    mobile: "color-mix(in srgb, #B8A2F0 22%, var(--tile))",
    kitchen: "color-mix(in srgb, #F3B27A 22%, var(--tile))",
    jewellery: "color-mix(in srgb, #78D0C6 22%, var(--tile))",
    toys: "color-mix(in srgb, #A5D97A 22%, var(--tile))",
  };
  const resolvedTileBg =
    categoryTintMap[product.categorySlug] ??
    (isDark ? product.darkTileBg : product.tileBg);

  const handleQuickAdd = () => {
    addItem(product.id, 1);
    showToast(`Added ${product.name} to cart`);
  };

  const handleWishlist = () => {
    const added = toggleWishlist(product.id);
    showToast(
      added
        ? `Saved ${product.name} to wishlist`
        : `Removed ${product.name} from wishlist`
    );
  };

  const safeImg = sanitizeImageSrc(product.images?.[0]);
  const hasImage = Boolean(safeImg);

  return (
    <article className={cn("group flex flex-col", className)}>
      {/* Tinted Product Tile */}
      <div
        className={cn(
          "relative flex aspect-square w-full items-center justify-center rounded-[24px] overflow-hidden transition-transform duration-200 group-hover:-translate-y-0.5 border border-line/40",
          !hasImage && "p-6"
        )}
        style={{
          backgroundColor: resolvedTileBg,
        }}
      >
        {product.tag && (
          <span className="absolute left-3.5 top-3.5 z-10 rounded-full bg-card px-2.5 py-0.5 text-[11px] font-medium text-fg shadow-2xs border border-line/50">
            {product.tag}
          </span>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute right-3.5 top-3.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-card text-fg shadow-2xs border border-line/50 transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer"
        >
          <Heart
            className={cn(
              "h-4 w-4 transition-colors",
              wishlisted ? "fill-fg text-fg" : "text-fg"
            )}
          />
        </button>

        <Link
          href={`/product/${product.id}`}
          aria-label={`View ${product.name}`}
          className="relative flex items-center justify-center w-full h-full"
        >
          {safeImg ? (
            <Image
              src={safeImg}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              priority={priority}
              placeholder="blur"
              blurDataURL={PRODUCT_BLUR_DATA_URL}
              unoptimized={safeImg.startsWith("data:")}
              className="object-cover transition-transform duration-200 group-hover:scale-105"
            />
          ) : (
            <ProductArt
              svgKey={product.svgKey}
              className="h-28 w-28 sm:h-32 sm:w-32 text-fg transition-transform duration-200 group-hover:scale-105"
            />
          )}
        </Link>
      </div>

      {/* Product Details Row */}
      <div className="mt-3 flex items-start justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <Link href={`/product/${product.id}`} className="hover:underline">
            <h3 className="truncate font-heading text-[15px] font-semibold text-fg leading-snug">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-muted mt-0.5">{product.category}</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-sm font-semibold text-fg">
              {formatPKR(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-xs text-muted line-through">
                {formatPKR(product.compareAtPrice)}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleQuickAdd}
          aria-label={`Add ${product.name} to cart`}
          className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg transition-all duration-150 hover:opacity-90 active:scale-95 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}
