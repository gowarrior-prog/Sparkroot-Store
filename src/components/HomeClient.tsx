"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Headphones,
  LayoutGrid,
  RotateCcw,
  Truck,
  Wallet,
} from "lucide-react";
import { AnnouncementMarquee } from "@/components/AnnouncementMarquee";
import { Navbar } from "@/components/Navbar";
import { Logo } from "@/components/Logo";
import { ProductArt } from "@/components/ProductArt";
import { ProductCard } from "@/components/ProductCard";
import { SectionHeading } from "@/components/SectionHeading";
import { Footer } from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminStore } from "@/store/adminStore";
import { useThemeStore } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { useZodForm } from "@/hooks/useZodForm";
import { newsletterSchema } from "@/lib/schemas";
import type { Category, Product } from "@/types/store";
import { cn } from "@/lib/utils";

interface HomeClientProps {
  initialProducts: Product[];
  initialCategories: Category[];
}

export function HomeClient({
  initialProducts,
  initialCategories,
}: HomeClientProps) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);

  const storeProducts = useAdminStore((s) => s.products);
  const storeCategories = useAdminStore((s) => s.categories);
  const hydrateCatalog = useAdminStore((s) => s.hydrateCatalog);
  const theme = useThemeStore((s) => s.theme);
  const showToast = useToastStore((s) => s.showToast);
  const isDark = theme === "sparkroot-dark";

  useEffect(() => {
    hydrateCatalog(initialProducts, initialCategories);
  }, [hydrateCatalog, initialCategories, initialProducts]);

  const products = storeProducts.length > 0 ? storeProducts : initialProducts;
  const categories =
    storeCategories.length > 0 ? storeCategories : initialCategories;

  const newsletterForm = useZodForm({
    schema: newsletterSchema,
    initialValues: { email: "" },
  });

  const isFiltering = activeCategory !== "all" || searchQuery.trim().length > 0;

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat =
        activeCategory === "all" || p.categorySlug === activeCategory;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [activeCategory, products, searchQuery]);

  const newArrivals = useMemo(
    () => products.filter((p) => p.isNewArrival).slice(0, 4),
    [products]
  );

  const bestSellers = useMemo(
    () => products.filter((p) => p.isBestSeller).slice(0, 4),
    [products]
  );

  const handleNewsletterSubmit = newsletterForm.handleSubmit((data) => {
    setSubscribedEmail(data.email);
    showToast("Subscribed to SparkRoot updates");
    newsletterForm.reset();
  });

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <AnnouncementMarquee />

      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6 animate-fade-up">
              <Badge variant="default">Everything Store</Badge>

              <h1 className="font-heading text-[42px] sm:text-[54px] lg:text-[60px] font-bold tracking-[-0.03em] leading-[1.04] text-fg">
                Everything
                <br />
                you need,
                <br />
                <span className="text-muted">in one place.</span>
              </h1>

              <p className="max-w-md text-sm sm:text-base leading-relaxed text-muted">
                Watches, fashion, mobile accessories, kitchen, jewellery, toys
                and more. Free delivery over Rs. 3,000, easy returns and cash on
                delivery.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/shop">
                  <Button size="lg" className="gap-2">
                    <span>Shop now</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="#categories">
                  <Button variant="outline" size="lg">
                    Browse categories
                  </Button>
                </Link>
              </div>

              {/* Small Stats */}
              <div className="pt-4 flex flex-wrap items-center gap-8 border-t border-line/70">
                <div>
                  <p className="font-heading text-xl font-bold text-fg">
                    {categories.length}
                  </p>
                  <p className="text-xs text-muted">Categories</p>
                </div>
                <div>
                  <p className="font-heading text-xl font-bold text-fg">
                    {products.length}+
                  </p>
                  <p className="text-xs text-muted">Curated items</p>
                </div>
                <div>
                  <p className="font-heading text-xl font-bold text-fg inline-flex items-center gap-1.5">
                    <span>COD</span>
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-yellow"
                      aria-hidden="true"
                    />
                  </p>
                  <p className="text-xs text-muted">Across Pakistan</p>
                </div>
              </div>
            </div>

            {/* Right Plain Card Tile with Logo Mark + Wordmark Only */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[420px] aspect-square">
                <div
                  className="pointer-events-none absolute -inset-3.5 rounded-[56px] border-[1.5px] border-line"
                  aria-hidden="true"
                />
                <div className="relative h-full w-full rounded-[44px] border border-line bg-card shadow-[0_30px_80px_rgba(0,0,0,0.12)] dark:shadow-[0_30px_80px_rgba(0,0,0,0.45)] flex items-center justify-center p-8 animate-float-subtle">
                  <Logo size="lg" stacked animate />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Category Grid */}
        <section
          id="categories"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
        >
          <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto pb-2 no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className="group flex flex-col items-center gap-2 shrink-0 cursor-pointer"
            >
              <span
                className={cn(
                  "flex h-16 w-16 sm:h-[72px] sm:w-[72px] items-center justify-center rounded-full border transition-all duration-200",
                  activeCategory === "all"
                    ? "border-fg bg-card ring-1 ring-fg"
                    : "border-line bg-tile group-hover:border-fg/50"
                )}
              >
                <LayoutGrid className="h-5 w-5 text-fg" />
              </span>
              <span
                className={cn(
                  "text-xs font-medium transition-colors",
                  activeCategory === "all" ? "text-fg font-semibold" : "text-muted"
                )}
              >
                All
              </span>
            </button>

            {categories.map((cat) => {
              const isSelected = activeCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.slug)}
                  className="group flex flex-col items-center gap-2 shrink-0 cursor-pointer"
                >
                  <span
                    className={cn(
                      "flex h-16 w-16 sm:h-[72px] sm:w-[72px] items-center justify-center rounded-full border transition-all duration-200 group-hover:-translate-y-0.5",
                      isSelected
                        ? "border-fg ring-1 ring-fg"
                        : "border-line/70 group-hover:border-fg/50"
                    )}
                    style={{
                      backgroundColor: isDark ? cat.darkTint : cat.tint,
                    }}
                  >
                    <ProductArt
                      svgKey={cat.iconKey}
                      className="h-7 w-7 text-fg"
                    />
                  </span>
                  <span
                    className={cn(
                      "text-xs font-medium transition-colors",
                      isSelected ? "text-fg font-semibold" : "text-muted group-hover:text-fg"
                    )}
                  >
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Filtered View OR New Arrivals + Best Sellers */}
        {isFiltering ? (
          <section
            id="featured"
            className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
          >
            <SectionHeading
              title={
                activeCategory !== "all"
                  ? `${categories.find((c) => c.slug === activeCategory)?.name ?? "Category"} products`
                  : "Search results"
              }
              rightAction={
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory("all");
                    setSearchQuery("");
                  }}
                  className="text-xs sm:text-sm font-medium text-fg underline underline-offset-4 hover:text-muted cursor-pointer"
                >
                  Clear filter ({filteredProducts.length})
                </button>
              }
            />

            {filteredProducts.length === 0 ? (
              <div className="mt-8 rounded-3xl border border-line bg-card p-10 text-center">
                <p className="font-heading text-lg font-semibold text-fg">
                  No products found
                </p>
                <p className="mt-1 text-sm text-muted">
                  Try another keyword or switch back to all categories.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setActiveCategory("all");
                    setSearchQuery("");
                  }}
                >
                  Show all products
                </Button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredProducts.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={idx < 4}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* New Arrivals */}
            <section
              id="new-arrivals"
              className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
            >
              <SectionHeading
                title="New arrivals"
                rightText={`${products.length} products`}
              />
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {newArrivals.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={idx < 4}
                  />
                ))}
              </div>
            </section>

            {/* Best Sellers */}
            <section
              id="featured"
              className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
            >
              <SectionHeading
                title="Best sellers"
                rightAction={
                  <button
                    type="button"
                    onClick={() => setActiveCategory("watches")}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-muted hover:text-fg transition-colors cursor-pointer"
                  >
                    <span>Browse all</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                }
              />
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {bestSellers.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={idx < 4}
                  />
                ))}
              </div>
            </section>
          </>
        )}

        {/* Sale Banner */}
        <section
          id="deals"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
        >
          <div className="relative overflow-hidden rounded-[28px] bg-[#0B0B0C] dark:bg-[#151517] border border-line/20 px-7 py-10 sm:px-12 sm:py-14 text-[#F5F5F2]">
            <div
              className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute right-6 -bottom-28 h-64 w-64 rounded-full bg-white/[0.04]"
              aria-hidden="true"
            />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
              <div className="max-w-xl space-y-3">
                <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#A2A2AA]">
                  Mega Deals
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-white">
                  Up to 30% off across
                  <br />
                  every category
                </h2>
                <p className="text-sm text-[#A2A2AA] max-w-md">
                  Watches, fashion, gadgets and more at special prices. Limited
                  time only.
                </p>
              </div>

              <div className="shrink-0">
                <Link
                  href="#new-arrivals"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-[#0B0B0C] transition-all duration-200 hover:opacity-90 active:scale-[0.98]"
                >
                  <span>Start shopping</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Why-Us Pillars */}
        <section
          id="why-us"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
        >
          <SectionHeading
            title="Why shop with SparkRoot"
            subtitle="Built for simple, dependable everyday shopping."
          />

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-line bg-card p-5 space-y-2.5 transition-colors hover:border-fg/30">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tile text-fg">
                <Truck className="h-5 w-5" />
              </div>
              <h3 className="font-heading text-base font-semibold text-fg">
                Free delivery
              </h3>
              <p className="text-xs leading-relaxed text-muted">
                Complimentary nationwide shipping on all orders over Rs. 3,000.
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-card p-5 space-y-2.5 transition-colors hover:border-fg/30">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tile text-fg">
                <Wallet className="h-5 w-5" />
              </div>
              <h3 className="font-heading text-base font-semibold text-fg inline-flex items-center gap-2">
                <span>Cash on delivery</span>
                <span
                  className="h-1.5 w-1.5 rounded-full bg-yellow"
                  aria-hidden="true"
                />
              </h3>
              <p className="text-xs leading-relaxed text-muted">
                Pay in cash at your doorstep anywhere in Pakistan with zero card
                hassle.
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-card p-5 space-y-2.5 transition-colors hover:border-fg/30">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tile text-fg">
                <RotateCcw className="h-5 w-5" />
              </div>
              <h3 className="font-heading text-base font-semibold text-fg">
                7-day easy returns
              </h3>
              <p className="text-xs leading-relaxed text-muted">
                Not the right fit? Request a quick exchange or return within 7
                days.
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-card p-5 space-y-2.5 transition-colors hover:border-fg/30">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tile text-fg">
                <Headphones className="h-5 w-5" />
              </div>
              <h3 className="font-heading text-base font-semibold text-fg">
                Responsive support
              </h3>
              <p className="text-xs leading-relaxed text-muted">
                Direct WhatsApp and email help from our team in Lahore.
              </p>
            </div>
          </div>
        </section>

        {/* Newsletter Section */}
        <section
          id="newsletter"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4 pb-16"
        >
          <div className="rounded-[28px] border border-line bg-card p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-1.5 max-w-md">
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-fg">
                Get weekly drops &amp; deals
              </h2>
              <p className="text-xs sm:text-sm text-muted">
                No spam — just new arrivals, restocks and subscriber-only offers.
              </p>
            </div>

            <form
              onSubmit={handleNewsletterSubmit}
              noValidate
              className="w-full max-w-md"
            >
              <div className="flex flex-col sm:flex-row gap-2.5">
                <Input
                  type="email"
                  name="email"
                  value={newsletterForm.values.email}
                  onChange={newsletterForm.onChange}
                  onBlur={newsletterForm.onBlur}
                  placeholder="you@example.com"
                  aria-label="Email address"
                  aria-invalid={Boolean(newsletterForm.errors.email)}
                  className={cn(
                    newsletterForm.errors.email && "border-danger"
                  )}
                />
                <Button type="submit" className="shrink-0">
                  Subscribe
                </Button>
              </div>
              {newsletterForm.errors.email && (
                <p className="mt-1.5 pl-3 text-xs text-danger" role="alert">
                  {newsletterForm.errors.email}
                </p>
              )}
              {subscribedEmail && !newsletterForm.errors.email && (
                <p className="mt-1.5 pl-3 text-xs text-muted">
                  Subscribed with {subscribedEmail}.
                </p>
              )}
            </form>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
