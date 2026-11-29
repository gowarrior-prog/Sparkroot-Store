"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ProductCard } from "@/components/ProductCard";
import { Footer } from "@/components/Footer";
import { useAdminStore } from "@/store/adminStore";
import { sanitizeClientText } from "@/lib/security/dompurify";
import type { Category, Product } from "@/types/store";
import { cn } from "@/lib/utils";

type SortOption = "featured" | "low" | "high" | "az";
const PAGE_SIZE = 16;

interface ShopClientProps {
  initialProducts: Product[];
  initialCategories: Category[];
}

export function ShopClient({
  initialProducts,
  initialCategories,
}: ShopClientProps) {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("cat") || "all";
  const initialQ = searchParams.get("q") || "";

  const [activeCategory, setActiveCategory] = useState<string>(initialCat);
  const [searchQuery, setSearchQuery] = useState<string>(initialQ);
  const [debouncedQuery, setDebouncedQuery] = useState<string>(initialQ);
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [currentPage, setCurrentPage] = useState<number>(1);

  const storeProducts = useAdminStore((s) => s.products);
  const storeCategories = useAdminStore((s) => s.categories);
  const hydrateCatalog = useAdminStore((s) => s.hydrateCatalog);

  useEffect(() => {
    hydrateCatalog(initialProducts, initialCategories);
  }, [hydrateCatalog, initialCategories, initialProducts]);

  const products = storeProducts.length > 0 ? storeProducts : initialProducts;
  const categories =
    storeCategories.length > 0 ? storeCategories : initialCategories;

  useEffect(() => {
    const paramCat = searchParams.get("cat");
    const paramQ = searchParams.get("q");
    if (paramCat) setActiveCategory(sanitizeClientText(paramCat));
    if (paramQ !== null) {
      const cleanQ = sanitizeClientText(paramQ);
      setSearchQuery(cleanQ);
      setDebouncedQuery(cleanQ);
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const filteredProducts = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchesCat =
        activeCategory === "all" || p.categorySlug === activeCategory;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    if (sortBy === "low") {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === "high") {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (sortBy === "az") {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [activeCategory, debouncedQuery, products, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />

      <main className="flex-1">
        <section className="mx-auto max-w-[1200px] px-6 pt-12 pb-3 space-y-5">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-sm text-muted"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-fg">Shop</span>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-6">
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-[64px] font-bold tracking-tight leading-none text-fg animate-fade-up">
              All products
            </h1>
            <p className="max-w-[380px] text-[15px] sm:text-base leading-relaxed text-muted animate-fade-up">
              Everyday essentials, carefully chosen. Filter by category or sort
              by price.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-[1200px] px-6 py-5 pb-2 space-y-5">
          <div className="flex items-center gap-2.5 overflow-x-auto py-1 no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setActiveCategory("all");
                setCurrentPage(1);
              }}
              aria-pressed={activeCategory === "all"}
              className={cn(
                "shrink-0 h-11 px-5 rounded-full border-[1.5px] text-sm font-semibold transition-all duration-200 cursor-pointer",
                activeCategory === "all"
                  ? "bg-accent text-accent-fg border-accent"
                  : "bg-transparent text-fg border-line hover:bg-tile"
              )}
            >
              All
            </button>
            {categories.map((cat) => {
              const selected = activeCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.slug);
                    setCurrentPage(1);
                  }}
                  aria-pressed={selected}
                  className={cn(
                    "shrink-0 h-11 px-5 rounded-full border-[1.5px] text-sm font-semibold transition-all duration-200 cursor-pointer",
                    selected
                      ? "bg-accent text-accent-fg border-accent"
                      : "bg-transparent text-fg border-line hover:bg-tile"
                  )}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative flex-1 min-w-[240px] max-w-[380px]">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products"
                aria-label="Search products"
                className="h-11 w-full rounded-full border border-line bg-card pl-11 pr-4 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-fg transition-colors"
              />
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm text-muted">
                {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "product" : "products"}
              </span>
              <label htmlFor="shop-sort" className="text-sm font-medium text-fg">
                Sort by
              </label>
              <select
                id="shop-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-11 rounded-full border border-line bg-card px-4 text-sm text-fg focus:outline-none focus:border-fg cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
                <option value="az">Name: A to Z</option>
              </select>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1200px] px-6 pt-5 pb-18 min-h-[560px]">
          {searchQuery.trim() && (
            <p className="mb-4 text-sm text-muted">
              Showing results for{" "}
              <span className="font-semibold text-fg">
                &ldquo;{sanitizeClientText(searchQuery.trim())}&rdquo;
              </span>
            </p>
          )}
          {filteredProducts.length === 0 ? (
            <p className="py-16 text-center text-base text-muted">
              Nothing matches your search. Try another word or pick a different
              category.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7">
                {paginatedProducts.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={idx < 4}
                  />
                ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="h-10 px-4 rounded-full border border-line text-sm font-medium text-fg disabled:opacity-40 hover:bg-tile transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-muted tabular-nums">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    className="h-10 px-4 rounded-full border border-line text-sm font-medium text-fg disabled:opacity-40 hover:bg-tile transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
