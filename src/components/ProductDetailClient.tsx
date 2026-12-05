"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Banknote,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Truck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ProductArt } from "@/components/ProductArt";
import { ProductCard } from "@/components/ProductCard";
import { Footer } from "@/components/Footer";
import { formatPKR } from "@/lib/format";
import { PRODUCT_BLUR_DATA_URL } from "@/lib/imageWebp";
import { useAdminStore } from "@/store/adminStore";
import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { useThemeStore } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import type { Product } from "@/types/store";
import { cn } from "@/lib/utils";

const SWATCHES = [
  {
    name: "Graphite",
    fill: "#3A3A40",
    lightTile: "#EDEDEA",
    darkTile: "#18181D",
  },
  {
    name: "Silver",
    fill: "#C9CCD2",
    lightTile: "#E4E8EE",
    darkTile: "#171B22",
  },
  {
    name: "Sand",
    fill: "#D9C3A0",
    lightTile: "#EFE6DA",
    darkTile: "#211C16",
  },
];

const SIZES = [
  { label: "S", sub: "38 mm" },
  { label: "M", sub: "40 mm" },
  { label: "L", sub: "42 mm" },
];

interface ProductDetailClientProps {
  initialProduct?: Product | null;
  initialRelated?: Product[];
}

export function ProductDetailClient({
  initialProduct = null,
  initialRelated = [],
}: ProductDetailClientProps) {
  const params = useParams<{ id: string }>();
  const products = useAdminStore((s) => s.products);
  const addItem = useCartStore((s) => s.addItem);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const theme = useThemeStore((s) => s.theme);
  const showToast = useToastStore((s) => s.showToast);

  const [mounted, setMounted] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(0);
  const [selectedSize, setSelectedSize] = useState(0);
  const [qty, setQty] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<string | null>("desc");

  useEffect(() => {
    setMounted(true);
  }, []);

  const product = useMemo(() => {
    const idOrSlug = params?.id;
    const fromStore = products.find(
      (p) => p.id === idOrSlug || p.slug === idOrSlug
    );
    return (
      (fromStore && fromStore.colors !== undefined ? fromStore : null) ??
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
  const wishlisted = mounted && wishlistItems.includes(product.id);
  const productImages = product.images ?? [];
  const productColors =
    product.colors && product.colors.length > 0
      ? product.colors.map((c) => ({
        name: c.name,
        fill: c.hex,
        lightTile: "#EDEDEA",
        darkTile: "#18181D",
      }))
      : SWATCHES;
  const productSizes =
    product.sizes && product.sizes.length > 0
      ? product.sizes.map((label) => ({ label, sub: "" }))
      : SIZES;
  const activeSwatch = productColors[selectedColor] ?? productColors[0];
  const tileBg = isDark ? activeSwatch.darkTile : activeSwatch.lightTile;

  const handleAddToCart = () => {
    if (product.stock <= 0) {
      showToast(`${product.name} is out of stock`, "danger");
      return;
    }
    addItem(product.id, qty, product.stock);
    showToast(`${product.name} (${qty}) added to cart`);
  };

  const handleWishlist = () => {
    const added = toggleWishlist(product.id);
    showToast(
      added
        ? `Saved ${product.name} to wishlist`
        : `Removed ${product.name} from wishlist`
    );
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
              <div className="space-y-3">
                <span className="block text-sm font-semibold text-fg">
                  Colour:{" "}
                  <span className="font-normal text-muted">
                    {activeSwatch.name}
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
                        style={{ backgroundColor: sw.fill }}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Pills */}
              <div className="space-y-3">
                <span className="block text-sm font-semibold text-fg">
                  Option:{" "}
                  <span className="font-normal text-muted">
                    {productSizes[selectedSize]?.label}
                    {productSizes[selectedSize]?.sub
                      ? ` (${productSizes[selectedSize]?.sub})`
                      : ""}
                  </span>
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {productSizes.map((sz, idx) => {
                    const active = selectedSize === idx;
                    return (
                      <button
                        key={sz.label}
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
                        {sz.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Qty + Add to Cart + Wishlist */}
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
                  onClick={handleAddToCart}
                  disabled={product.stock <= 0}
                  className="flex-1 min-w-[220px] h-14 px-7 rounded-full bg-accent text-accent-fg text-base font-semibold tabular-nums transition-all duration-150 hover:opacity-90 active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {product.stock <= 0
                    ? "Out of stock"
                    : `Add to cart · ${formatPKR(product.price * qty)}`}
                </button>

                <button
                  type="button"
                  onClick={handleWishlist}
                  aria-label="Save to wishlist"
                  aria-pressed={wishlisted}
                  className="h-14 w-14 rounded-full border-[1.5px] border-line bg-card text-fg grid place-items-center hover:bg-tile transition-colors cursor-pointer"
                >
                  <Heart
                    className={cn(
                      "h-5 w-5",
                      wishlisted ? "fill-fg text-fg" : "text-fg"
                    )}
                  />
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
