import React from "react";
import Link from "next/link";
import { InstallAppButton } from "@/components/InstallAppButton";
import { Logo } from "@/components/Logo";
import { NotificationsButton } from "@/components/NotificationsButton";

// prefetch={false} on /login and /account: src/proxy.ts locks the visitor to the
// login page as soon as /login is requested, and a prefetch counts as a request.
export function Footer() {
  return (
    <footer
      id="footer"
      className="mt-auto border-t border-line bg-bg pt-14 pb-8"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <Logo size="xl" subtitle="EVERYTHING STORE" />
            <div className="flex flex-wrap gap-2.5">
              <InstallAppButton className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-accent-fg hover:opacity-90 transition-opacity" />
              <NotificationsButton className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-card px-5 text-sm font-semibold text-fg hover:bg-tile transition-colors" />
            </div>
          </div>

          {/* Links Columns */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs sm:text-sm">
            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.12em] uppercase text-muted mb-3">
                Shop
              </h3>
              <ul className="space-y-2.5 text-fg">
                <li>
                  <Link href="/#new-arrivals" className="hover:text-muted transition-colors">
                    New arrivals
                  </Link>
                </li>
                <li>
                  <Link href="/shop?cat=watches" className="hover:text-muted transition-colors">
                    Watches
                  </Link>
                </li>
                <li>
                  <Link href="/#deals" className="hover:text-muted transition-colors">
                    Sale
                  </Link>
                </li>
                <li>
                  <Link href="/shop?cat=toys" className="hover:text-muted transition-colors">
                    Toys
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.12em] uppercase text-muted mb-3">
                Help
              </h3>
              <ul className="space-y-2.5 text-fg">
                <li>
                  <Link href="/orders" className="hover:text-muted transition-colors">
                    My orders
                  </Link>
                </li>
                <li>
                  <Link href="/returns" className="hover:text-muted transition-colors">
                    Returns
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-muted transition-colors">
                    Contact us
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-muted transition-colors">
                    About us
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="hover:text-muted transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-muted transition-colors">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.12em] uppercase text-muted mb-3">
                Account
              </h3>
              <ul className="space-y-2.5 text-fg">
                <li>
                  <Link href="/account" prefetch={false} className="hover:text-muted transition-colors">
                    My account
                  </Link>
                </li>
                <li>
                  <Link href="/login" prefetch={false} className="hover:text-muted transition-colors">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className="hover:text-muted transition-colors">
                    Cart
                  </Link>
                </li>
                <li>
                  <Link href="/checkout" className="hover:text-muted transition-colors">
                    Checkout
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.12em] uppercase text-muted mb-3">
                Visit us
              </h3>
              <ul className="space-y-2.5 text-fg">
                <li className="text-muted">sparkrootofficial@gmail.com</li>
                <li className="pt-1">
                  <a
                    href="https://www.instagram.com/sparkrootonlineshop?jplx=Z20wbjFwbXg0djht"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Sparkroot Instagram"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line text-fg hover:text-muted hover:border-muted transition-colors"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
            <p>© 2026 SparkRoot, Everything Store. All rights reserved.</p>
            <div className="flex items-center gap-3">
              <Link href="/privacy-policy" className="hover:text-fg transition-colors">
                Privacy Policy
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/terms" className="hover:text-fg transition-colors">
                Terms of Service
              </Link>
            </div>
          </div>
          <p className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-yellow" aria-hidden="true" />
            <span>Cash on delivery available</span>
          </p>
        </div>
      </div>
    </footer>
  );
}