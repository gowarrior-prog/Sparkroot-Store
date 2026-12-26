"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { AlertsBell } from "@/components/AlertsBell";
import { InstallAppButton } from "@/components/InstallAppButton";
import { Logo } from "@/components/Logo";
import { NotificationsButton } from "@/components/NotificationsButton";
import { ProductArt } from "@/components/ProductArt";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { PRODUCT_BLUR_DATA_URL } from "@/lib/imageWebp";
import { sanitizeImageSrc } from "@/lib/security/url";
import { CATEGORIES } from "@/data/categories";
import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { useAuthStore } from "@/store/authStore";
import { useAdminStore } from "@/store/adminStore";
import { useMounted } from "@/hooks/useMounted";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/store";

interface NavbarProps {
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  activeCategory?: string;
  onSelectCategory?: (slug: string) => void;
}

export function Navbar({
  searchQuery,
  onSearchChange,
  activeCategory = "all",
  onSelectCategory,
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const mounted = useMounted();
  const [localSearch, setLocalSearch] = useState(searchQuery ?? "");
  const [shopOpen, setShopOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const shopRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const cartItems = useCartStore((s) => s.items);
  const wishlistItems = useWishlistStore((s) => s.items);
  const products = useAdminStore((s) => s.products);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  // Outside click handler
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (shopRef.current && !shopRef.current.contains(e.target as Node)) {
        setShopOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Escape key closes suggestions
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSearchOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const cartCount = mounted
    ? cartItems
        .filter((item) => products.some((p) => p.id === item.productId))
        .reduce((sum, item) => sum + item.quantity, 0)
    : 0;

  const wishlistCount = mounted
    ? wishlistItems.filter((id) => products.some((p) => p.id === id)).length
    : 0;

  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery);
  if (searchQuery !== prevSearchQuery) {
    setPrevSearchQuery(searchQuery);
    if (searchQuery !== undefined) setLocalSearch(searchQuery);
  }

  useEffect(() => {
    if (!onSearchChange) return;
    const timer = setTimeout(() => {
      onSearchChange(localSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch, onSearchChange]);

  // Fast client-side suggestions
  const suggestions = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    if (!q || q.length < 1) return [];

    return products
      .filter((p) => {
        const name = (p.name || "").toLowerCase();
        const desc = (p.description || "").toLowerCase();
        const cat = (p.category || "").toLowerCase();
        return name.includes(q) || desc.includes(q) || cat.includes(q);
      })
      .slice(0, 8);
  }, [localSearch, products]);

  const queryValue = localSearch;

  const handleSearchInput = (val: string) => {
    setLocalSearch(val);
    setSearchOpen(true);
  };

  const handleSearchSubmit = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    const q = localSearch.trim();
    if (!onSearchChange) {
      router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
    } else {
      onSearchChange(q);
    }
  };

  const handleSuggestionClick = (product: Product) => {
    setSearchOpen(false);
    setLocalSearch("");
    setMobileMenuOpen(false);
    router.push(`/product/${product.id}`);
  };

  const handleCategoryPick = (slug: string) => {
    setShopOpen(false);
    setMobileMenuOpen(false);
    if (onSelectCategory) {
      onSelectCategory(slug);
    } else {
      router.push(slug === "all" ? "/shop" : `/shop?cat=${slug}`);
    }
  };

  const isHome = pathname === "/";
  const isShop = pathname.startsWith("/shop") || pathname.startsWith("/product");
  const isAbout = pathname.startsWith("/about");
  const isContact = pathname.startsWith("/contact");

  const navLinkClass = (active: boolean) =>
    cn(
      "relative inline-flex items-center gap-1 py-1 transition-colors",
      active
        ? "text-fg font-semibold border-b-2 border-fg"
        : "text-muted hover:text-fg"
    );

  // Search Suggestions Dropdown
  const renderSearchSuggestions = (isMobile = false) => {
    if (!searchOpen || suggestions.length === 0) return null;

    return (
      <div
        className={cn(
          "absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl border border-line bg-card shadow-xl overflow-hidden animate-fade-up",
          isMobile ? "mx-0" : ""
        )}
      >
        <div className="max-h-80 overflow-y-auto py-2">
          {suggestions.map((product) => {
            const thumb = sanitizeImageSrc(product.images?.[0]);
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => handleSuggestionClick(product)}
                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-tile transition-colors text-left cursor-pointer"
              >
                <div className="relative w-11 h-11 rounded-xl bg-tile grid place-items-center shrink-0 overflow-hidden border border-line/40">
                  {thumb ? (
                    <Image
                      src={thumb}
                      alt={product.name}
                      fill
                      sizes="44px"
                      placeholder="blur"
                      blurDataURL={PRODUCT_BLUR_DATA_URL}
                      unoptimized={thumb.startsWith("data:")}
                      className="object-cover"
                    />
                  ) : (
                    <ProductArt
                      svgKey={product.svgKey || "aero-watch"}
                      className="w-6 h-6"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-fg truncate">
                    {product.name}
                  </p>
                  <p className="text-xs text-muted truncate">
                    {product.category || "Product"}
                    {product.price != null && (
                      <span className="ml-2 font-semibold text-fg">
                        Rs {product.price}
                      </span>
                    )}
                    <span className="ml-2">
                      · {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                    </span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="border-t border-line">
          <button
            type="button"
            onClick={handleSearchSubmit}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-fg hover:bg-tile transition-colors"
          >
            <span>View all results for “{localSearch.trim()}”</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-bg/90 backdrop-blur-md border-b border-line/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-2 sm:gap-4">
          {/* Brand Logo */}
          <Link href="/" className="shrink-0 focus:outline-none">
            <Logo size="sm" subtitle="EVERYTHING STORE" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <Link href="/" className={navLinkClass(isHome)}>
              Home
            </Link>

            <div className="relative" ref={shopRef}>
              <button
                type="button"
                onClick={() => {
                  setShopOpen((prev) => !prev);
                  setAccountOpen(false);
                  setSearchOpen(false);
                }}
                className={cn(navLinkClass(isShop), "cursor-pointer")}
                aria-expanded={shopOpen}
                aria-haspopup="menu"
              >
                <span>Shop</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-200",
                    shopOpen && "rotate-180"
                  )}
                />
              </button>

              {shopOpen && (
                <div
                  role="menu"
                  className="absolute left-0 top-full mt-3 w-[320px] rounded-[22px] border border-line bg-card p-2.5 shadow-xl animate-fade-up"
                >
                  <span className="block px-3 pt-1.5 pb-2 text-[11px] font-semibold tracking-[0.18em] uppercase text-muted">
                    Shop by category
                  </span>
                  <div className="flex flex-col gap-0.5">
                    {CATEGORIES.map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/shop?cat=${cat.slug}`}
                        onClick={() => {
                          setShopOpen(false);
                          onSelectCategory?.(cat.slug);
                        }}
                        className={cn(
                          "flex items-center gap-3 px-2.5 py-2 rounded-xl transition-colors",
                          activeCategory === cat.slug
                            ? "bg-tile text-fg"
                            : "hover:bg-tile/70 text-fg"
                        )}
                      >
                        <span className="w-9 h-9 rounded-full bg-tile grid place-items-center shrink-0">
                          <ProductArt svgKey={cat.iconKey} className="w-5 h-5" />
                        </span>
                        <span className="flex flex-col">
                          <span className="text-sm font-semibold leading-tight">
                            {cat.name}
                          </span>
                          <span className="text-xs text-muted">
                            {cat.description}
                          </span>
                        </span>
                      </Link>
                    ))}
                  </div>
                  <Link
                    href="/shop"
                    onClick={() => setShopOpen(false)}
                    className="mt-1.5 pt-2.5 px-3 pb-1.5 border-t border-line flex items-center justify-between text-sm font-semibold text-fg hover:text-muted transition-colors"
                  >
                    <span>View all products</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>

            <Link href="/about" className={navLinkClass(isAbout)}>
              About
            </Link>
            <Link href="/contact" className={navLinkClass(isContact)}>
              Contact
            </Link>
          </nav>

          {/* Search + Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {/* Desktop Search */}
            <div
              className="relative hidden md:block w-44 lg:w-56 xl:w-64"
              ref={searchRef}
            >
              <form onSubmit={handleSearchSubmit} className="relative">
                <button
                  type="submit"
                  aria-label="Search"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted hover:text-fg cursor-pointer z-10"
                >
                  <Search className="h-4 w-4" />
                </button>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={queryValue}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  onFocus={() => setSearchOpen(true)}
                  placeholder="Search products..."
                  aria-label="Search products"
                  autoComplete="off"
                  className="h-9 w-full rounded-full border border-line bg-card pl-9 pr-4 text-xs text-fg placeholder:text-muted focus:outline-none focus:border-fg transition-colors"
                />
              </form>

              {renderSearchSuggestions()}
            </div>

            <InstallAppButton
              iconOnly
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full text-fg hover:bg-tile transition-colors"
            />

            <AlertsBell />

            {/* Wishlist */}
            <Link
              href="/wishlist"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-fg hover:bg-tile transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-fg">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Account Dropdown */}
            <div className="relative hidden sm:block" ref={accountRef}>
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((prev) => !prev);
                  setShopOpen(false);
                  setSearchOpen(false);
                }}
                aria-label="Account menu"
                aria-expanded={accountOpen}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-fg hover:bg-tile transition-colors cursor-pointer"
              >
                {mounted && isAuthenticated && user?.name ? (
                  <span className="h-8 w-8 rounded-full bg-fg text-bg text-xs font-bold grid place-items-center uppercase">
                    {user.name.trim()[0]}
                  </span>
                ) : (
                  <User className="h-[18px] w-[18px]" />
                )}
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-3 w-52 rounded-[20px] border border-line bg-card p-2 shadow-xl animate-fade-up"
                >
                  {mounted && isAuthenticated && user?.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setAccountOpen(false)}
                      className="block px-3 py-2 rounded-xl text-sm font-medium text-fg hover:bg-tile transition-colors"
                    >
                      Admin panel
                    </Link>
                  )}
                  {mounted && isAuthenticated && user?.role !== "admin" && (
                    <Link
                      href="/account"
                      onClick={() => setAccountOpen(false)}
                      className="block px-3 py-2 rounded-xl text-sm font-medium text-fg hover:bg-tile transition-colors"
                    >
                      My account
                    </Link>
                  )}
                  <Link
                    href="/wishlist"
                    onClick={() => setAccountOpen(false)}
                    className="block px-3 py-2 rounded-xl text-sm font-medium text-fg hover:bg-tile transition-colors"
                  >
                    Wishlist
                  </Link>
                  <Link
                    href="/orders"
                    onClick={() => setAccountOpen(false)}
                    className="block px-3 py-2 rounded-xl text-sm font-medium text-fg hover:bg-tile transition-colors"
                  >
                    My orders
                  </Link>
                  <Link
                    href="/messages"
                    onClick={() => setAccountOpen(false)}
                    className="block px-3 py-2 rounded-xl text-sm font-medium text-fg hover:bg-tile transition-colors"
                  >
                    Messages
                  </Link>
                  <Link
                    href="/returns"
                    onClick={() => setAccountOpen(false)}
                    className="block px-3 py-2 rounded-xl text-sm font-medium text-fg hover:bg-tile transition-colors"
                  >
                    Returns
                  </Link>
                  <div className="mt-1 pt-1 border-t border-line">
                    {mounted && isAuthenticated ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          setSignOutConfirmOpen(true);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-danger hover:bg-tile transition-colors cursor-pointer"
                      >
                        Sign out
                      </button>
                    ) : (
                      <Link
                        href="/login"
                        prefetch={false}
                        onClick={() => setAccountOpen(false)}
                        className="block px-3 py-2 rounded-xl text-sm font-medium text-fg hover:bg-tile transition-colors"
                      >
                        Sign in
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Cart */}
            <Link
              href="/cart"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-fg hover:bg-tile transition-colors"
              aria-label="Shopping cart"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-fg">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((prev) => !prev);
                setSearchOpen(false);
              }}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-full text-fg hover:bg-tile transition-colors cursor-pointer"
              aria-label="Toggle mobile menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile search + nav drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden pb-4 pt-2 border-t border-line/60 space-y-3 animate-fade-up">
            <div className="relative" ref={searchRef}>
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  type="search"
                  value={queryValue}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  onFocus={() => setSearchOpen(true)}
                  placeholder="Search products..."
                  aria-label="Search products"
                  autoComplete="off"
                  className="h-10 w-full rounded-full border border-line bg-card pl-9 pr-4 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-fg"
                />
              </form>
              {renderSearchSuggestions(true)}
            </div>

            <div className="flex flex-col divide-y divide-line text-sm font-medium">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-fg"
              >
                Home
              </Link>
              <Link
                href="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-fg"
              >
                Shop all
              </Link>
              <Link
                href="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-fg"
              >
                About us
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-fg"
              >
                Contact
              </Link>
              <Link
                href="/wishlist"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-fg"
              >
                Wishlist
              </Link>
              <Link
                href="/orders"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-fg"
              >
                My orders
              </Link>
              <Link
                href="/returns"
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-fg"
              >
                Returns
              </Link>
              <Link
                href={
                  mounted && isAuthenticated
                    ? user?.role === "admin"
                      ? "/admin"
                      : "/account"
                    : "/login"
                }
                prefetch={false}
                onClick={() => setMobileMenuOpen(false)}
                className="py-3 text-fg"
              >
                {mounted && isAuthenticated
                  ? user?.role === "admin"
                    ? "Admin panel"
                    : "My account"
                  : "Sign in"}
              </Link>
              <InstallAppButton className="flex items-center gap-2 py-3 text-left text-fg" />
              <NotificationsButton className="flex items-center gap-2 py-3 text-left text-fg" />
            </div>
          </div>
        )}
      </div>

      {/* Mobile category chips */}
      <div className="md:hidden border-t border-line/50 px-4 py-2 overflow-x-auto flex items-center gap-2 no-scrollbar">
        <button
          type="button"
          onClick={() => handleCategoryPick("all")}
          className={cn(
            "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
            activeCategory === "all" && isShop
              ? "bg-accent text-accent-fg"
              : "bg-tile text-muted hover:text-fg"
          )}
        >
          All
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryPick(cat.slug)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
              activeCategory === cat.slug
                ? "bg-accent text-accent-fg"
                : "bg-tile text-muted hover:text-fg"
            )}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <ConfirmModal
        open={signOutConfirmOpen}
        title="Sign out?"
        description="Are you sure you want to sign out of your account?"
        confirmLabel="Sign out"
        icon="logout"
        variant="danger"
        onConfirm={() => {
          logout();
          void fetch("/api/auth/logout", { method: "POST" });
          setSignOutConfirmOpen(false);
          router.push("/login");
        }}
        onCancel={() => setSignOutConfirmOpen(false)}
      />
    </header>
  );
}