"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Package, ShoppingBag, Store, User } from "lucide-react";
import { useMounted } from "@/hooks/useMounted";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { cn } from "@/lib/utils";

/** Pages with their own bottom button, or outside the shop. */
const HIDDEN_ON = ["/admin", "/login", "/setup", "/checkout", "/product/"];

/** App-style navigation within thumb reach on phones. */
export function BottomNav() {
  const pathname = usePathname() || "/";
  const mounted = useMounted();
  const user = useAuthStore((s) => s.user);
  const cartCount = useCartStore((s) =>
    s.items.reduce((sum, i) => sum + i.quantity, 0)
  );

  if (HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;

  const accountHref = !user
    ? "/login"
    : user.role === "admin"
      ? "/admin"
      : "/account";
  const links = [
    { href: "/", label: "Home", icon: Home },
    { href: "/shop", label: "Shop", icon: Store },
    { href: "/cart", label: "Cart", icon: ShoppingBag, count: cartCount },
    { href: "/orders", label: "Orders", icon: Package },
    {
      href: accountHref,
      label: user ? "Account" : "Sign in",
      icon: User,
      // A prefetch of /login locks the visitor to it, see src/proxy.ts
      prefetch: false,
    },
  ];

  return (
    <>
      {/* Keeps the end of the page clear of the bar */}
      <div className="h-16 md:hidden" aria-hidden="true" />
      <nav
        aria-label="Quick links"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid grid-cols-5">
          {links.map(({ href, label, icon: Icon, count, prefetch }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <li key={label}>
                <Link
                  href={href}
                  prefetch={prefetch}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center gap-1 text-[11px]",
                    active ? "font-semibold text-fg" : "text-muted"
                  )}
                >
                  <span className="relative">
                    <Icon
                      className="h-5 w-5"
                      strokeWidth={active ? 2.4 : 1.8}
                    />
                    {mounted && count ? (
                      <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-fg">
                        {count}
                      </span>
                    ) : null}
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
