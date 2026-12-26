"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Banknote,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ProductArt } from "@/components/ProductArt";
import { ProductCard } from "@/components/ProductCard";
import { Footer } from "@/components/Footer";
import { useMounted } from "@/hooks/useMounted";
import { formatPKR } from "@/lib/format";
import { PRODUCT_BLUR_DATA_URL } from "@/lib/imageWebp";
import { useAdminStore } from "@/store/adminStore";
import { useCartStore } from "@/store/cartStore";
import { useThemeStore } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import type { Product } from "@/types/store";
import { cn } from "@/lib/utils";

const LIGHT_TILE = "#EDEDEA";
const DARK_TILE = "#18181D";

interface ProductDetailClientProps {
  initialProduct?: Product | null;
  initialRelated?: Product[];
}

export function ProductDetailClient({
  initialProduct = null,
  initialRelated = [],
}: ProductDetailClientProps) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const products = useAdminStore((s) => s.products);
  const addItem = useCartStore((s) => s.addItem);
  const theme = useThemeStore((s) => s.theme);
  const showToast = useToastStore((s) => s.showToast);

  const mounted = useMounted();
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(0);
  const [selectedSize, setSelectedSize] = useState(0);
  const [qty, setQty] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<string | null>("desc");

  const product = useMemo(() => {
    const idOrSlug = params?.id;
    const fromStore = products.find(
      (p) => p.id === idOrSlug || p.slug === idOrSlug
    );
    return (
      (fromStore && fromStore.description ? fromStore : null) ??
      initialProduct ??
      fromStore ??
      products[0]
    );
  }, [initialProduct, params?.id, products]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const pool = products.length > 0 ? products : initialRelated;
    const sameCat = pool.filter(
      (p) => p.id !== product.id && p.categorySlug === product.categorySlug
    );
    const others = pool.filter(
      (p) => p.id !== product.id && p.categorySlug !== product.categorySlug
    );
    return [...sameCat, ...others].slice(0, 4);
  }, [initialRelated, product, products]);

  if (!product) return null;

  const isDark = mounted && theme === "sparkroot-dark";
  const productImages = product.images ?? [];
  const productColors = product.colors ?? [];
  const productSizes = product.sizes ?? [];
  const activeColor = productColors[selectedColor] ?? productColors[0];
  const activeSize = productSizes[selectedSize] ?? productSizes[0];
  const tileBg = isDark ? DARK_TILE : LIGHT_TILE;
  const options = {
    ...(activeColor ? { color: activeColor.name } : {}),
    ...(activeSize ? { size: activeSize } : {}),
  };

  const handleAddToCart = () => {
    if (product.stock <= 0) {
      showToast(`${product.name} is out of stock`, "danger");
      return;
    }
    addItem(product.id, qty, product.stock, options);
    showToast(`${product.name} (${qty}) added to cart`);
  };

  const handleBuyNow = () => {
    if (product.stock <= 0) {
      showToast(`${product.name} is out of stock`, "danger");
      return;
    }
    const query = new URLSearchParams({
      buyNow: product.id,
      qty: String(qty),
      ...options,
    });
    router.push(`/checkout?${query}`);
  };

  const accordionItems = [
    {
      id: "desc",
      title: "Description & details",
      body: `${product.description} Crafted for daily reliability with a clean, understated finish. Currently ${product.stock} units in stock.`,
    },
    {
      id: "shipping",
      title: "Shipping & cash on delivery",
      body: "Orders ship nationwide within 24 hours. Free delivery on orders over Rs. 3,000; Rs. 250 flat fee otherwise. Pay in cash when your parcel arrives.",
    },
    {
      id: "returns",
      title: "Returns & warranty",
      body: "Unused items in original packaging can be returned or exchanged within 7 days of delivery through our quick Returns portal.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <Navbar />

      <main className="flex-1">
        <section className="mx-auto max-w-[1200px] px-6 pt-10 pb-18">
          <div className="flex flex-wrap items-start gap-12">
            {/* Left Gallery Tile */}
            <div className="flex-1 basis-[440px] min-w-0 animate-fade-up space-y-3">
              <div
                className="relative aspect-square rounded-[36px] flex items-center justify-center overflow-hidden transition-colors duration-300 border border-line/40"
                style={{ backgroundColor: tileBg }}
              >
                {productImages.length > 0 ? (
                  <Image
                    src={productImages[selectedImage] ?? productImages[0]}
                    alt={product.name}
                    fill
                    priority
                    sizes="(max-width: 768px) 100vw, 50vw"
                    placeholder="blur"
                    blurDataURL={PRODUCT_BLUR_DATA_URL}
                    unoptimized={(productImages[selectedImage] ?? productImages[0]).startsWith("data:")}
                    className="object-cover"
                  />
                ) : (
                  <>
                    <div
                      className="pointer-events-none absolute w-[64%] aspect-square rounded-full bg-card/70"
                      aria-hidden="true"
                    />
                    <div className="relative w-1/2 animate-float-subtle">
                      <ProductArt
                        svgKey={product.svgKey}
                        className="w-full h-auto text-fg"
                      />
                    </div>
                  </>
                )}
                {product.tag && (
                  <span className="absolute top-5 left-5 px-3.5 py-1.5 rounded-full bg-card text-xs font-semibold tracking-wide text-fg border border-line/50">
                    {product.tag}
                  </span>
                )}
              </div>

              {productImages.length > 1 && (
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {productImages.map((src, idx) => (
                    <button
                      key={`${src.slice(0, 24)}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImage(idx)}
                      className={cn(
                        "relative h-16 w-16 shrink-0 rounded-2xl overflow-hidden border-2 transition-all cursor-pointer",
                        selectedImage === idx
                          ? "border-fg"
                          : "border-line opacity-70 hover:opacity-100"
                      )}
                    >
                      <Image
                        src={src}
                        alt={`${product.name} ${idx + 1}`}
                        fill
                        sizes="64px"
                        placeholder="blur"
                        blurDataURL={PRODUCT_BLUR_DATA_URL}
                        unoptimized={src.startsWith("data:")}
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Info & Actions */}
            <div className="flex-1 basis-[380px] min-w-0 flex flex-col gap-7 animate-fade-up">
              <nav
                aria-label="Breadcrumb"
                className="flex flex-wrap items-center gap-2 text-sm text-muted"
              >
                <Link href="/" className="hover:underline">
                  Home
                </Link>
                <span aria-hidden="true">/</span>
                <Link href="/shop" className="hover:underline">
                  Shop
                </Link>
                <span aria-hidden="true">/</span>
                <span className="text-fg">{product.name}</span>
              </nav>

              <div className="space-y-3">
                <h1 className="font-heading text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight leading-none text-fg">
                  {product.name}
                </h1>
                <div className="flex items-baseline gap-3">
                  <span className="text-[28px] font-semibold tabular-nums text-fg">
                    {formatPKR(product.price)}
                  </span>
                  {product.compareAtPrice &&
                    product.compareAtPrice > product.price && (
                      <span className="text-base text-muted line-through tabular-nums">
                        {formatPKR(product.compareAtPrice)}
                      </span>
                    )}
                </div>
                <p className="max-w-[480px] text-[17px] leading-relaxed text-muted">
                  {product.description}
                </p>
              </div>

              {/* Colour Swatches */}
              {activeColor && (
                <div className="space-y-3">
                  <span className="block text-sm font-semibold text-fg">
                    Colour:{" "}
                    <span className="font-normal text-muted">
                      {activeColor.name}
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    {productColors.map((sw, idx) => (
                      <button
                        key={`${sw.name}-${idx}`}
                        type="button"
                        onClick={() => setSelectedColor(idx)}
                        aria-label={sw.name}
                        aria-pressed={selectedColor === idx}
                        className={cn(
                          "h-11 w-11 rounded-full border-2 p-1 transition-transform duration-150 hover:scale-105 cursor-pointer",
                          selectedColor === idx ? "border-fg" : "border-transparent"
                        )}
                      >
                        <span
                          className="block h-full w-full rounded-full border border-black/15 dark:border-white/15"
                          style={{ backgroundColor: sw.hex }}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size Pills */}
              {activeSize && (
                <div className="space-y-3">
                  <span className="block text-sm font-semibold text-fg">
                    Size:{" "}
                    <span className="font-normal text-muted">
                      {activeSize}
                    </span>
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {productSizes.map((sz, idx) => {
                      const active = selectedSize === idx;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSelectedSize(idx)}
                          aria-pressed={active}
                          className={cn(
                            "min-w-[72px] h-12 px-4 rounded-[14px] border-[1.5px] text-[15px] font-semibold transition-all duration-150 cursor-pointer",
                            active
                              ? "border-accent bg-accent text-accent-fg"
                              : "border-line bg-card text-fg hover:border-fg"
                          )}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Qty + Buy Now + Add to Cart Icon */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 h-14 px-1.5 rounded-full border-[1.5px] border-line bg-card">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="h-11 w-11 rounded-full grid place-items-center text-fg hover:bg-tile transition-colors cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span
                    aria-live="polite"
                    className="min-w-[32px] text-center text-base font-semibold tabular-nums text-fg"
                  >
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQty((q) =>
                        Math.min(Math.max(1, product.stock), q + 1)
                      )
                    }
                    disabled={qty >= product.stock}
                    aria-label="Increase quantity"
                    className="h-11 w-11 rounded-full grid place-items-center text-fg hover:bg-tile transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={product.stock <= 0}
                  className="flex-1 min-w-[200px] h-14 px-7 rounded-full bg-accent text-accent-fg text-base font-semibold tabular-nums transition-all duration-150 hover:opacity-90 active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {product.stock <= 0
                    ? "Out of stock"
                    : `Buy now · ${formatPKR(product.price * qty)}`}
                </button>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={product.stock <= 0}
                  aria-label="Add to cart"
                  title="Add to cart"
                  className="h-14 w-14 rounded-full border-[1.5px] border-line bg-card text-fg grid place-items-center hover:bg-tile transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  <ShoppingBag className="h-5 w-5" />
                </button>
              </div>

              {/* Delivery & COD Assurance Box */}
              <div className="rounded-[20px] bg-tile p-5 space-y-3.5 text-sm text-fg">
                <div className="flex items-center gap-3.5">
                  <Truck className="h-5 w-5 shrink-0 text-fg" />
                  <span>Free delivery on orders over Rs. 3,000</span>
                </div>
                <div className="flex items-center gap-3.5">
                  <Banknote className="h-5 w-5 shrink-0 text-fg" />
                  <span className="inline-flex items-center gap-2">
                    <span>Cash on delivery available</span>
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-yellow"
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <div className="flex items-center gap-3.5">
                  <RotateCcw className="h-5 w-5 shrink-0 text-fg" />
                  <span>Easy returns within 7 days</span>
                </div>
              </div>

              {/* Accordion */}
              <div className="border-t border-line">
                {accordionItems.map((sec) => {
                  const isOpen = openAccordion === sec.id;
                  return (
                    <div key={sec.id} className="border-b border-line">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setOpenAccordion(isOpen ? null : sec.id)
                        }
                        className="w-full min-h-[56px] flex items-center justify-between gap-4 text-left text-base font-semibold text-fg cursor-pointer"
                      >
                        <span>{sec.title}</span>
                        <Plus
                          className={cn(
                            "h-5 w-5 shrink-0 transition-transform duration-200",
                            isOpen && "rotate-45"
                          )}
                        />
                      </button>
                      {isOpen && (
                        <p className="pb-5 text-[15px] leading-relaxed text-muted animate-fade-up">
                          {sec.body}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Phones: price and Buy now stay in reach while scrolling */}
        <div className="md:hidden sticky bottom-0 z-30 flex items-center gap-3 border-t border-line bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={product.stock <= 0}
            className="h-12 flex-1 rounded-full border-[1.5px] border-fg text-sm font-semibold text-fg cursor-pointer disabled:opacity-50"
          >
            Add to cart
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={product.stock <= 0}
            className="h-12 flex-1 rounded-full bg-accent text-sm font-semibold text-accent-fg cursor-pointer disabled:opacity-50"
          >
            {product.stock <= 0
              ? "Out of stock"
              : `Buy · ${formatPKR(product.price * qty)}`}
          </button>
        </div>

        {/* Related Products */}
        <section className="mx-auto max-w-[1200px] px-6 pb-20 space-y-7">
          <h2 className="font-heading text-3xl font-bold tracking-tight text-fg">
            You may also like
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-7">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
