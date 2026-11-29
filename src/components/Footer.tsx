import React from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";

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
            <Logo size="xl" showWordmark={false} />
            <p className="max-w-xs text-xs sm:text-sm leading-relaxed text-muted">
              Watches, fashion, mobile accessories, kitchen, jewellery, toys and
              more. One store for everything you need.
            </p>
          </div>

          {/* Links Columns */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs sm:text-sm">
            <div>
              <h3 className="text-[11px] font-semibold tracking-[0.12em] uppercase text-muted mb-3">
                Shop
              </h3>
              <ul className="space-y-2.5 text-fg">
                <li>
                  <Link href="#new-arrivals" className="hover:text-muted transition-colors">
                    New arrivals
                  </Link>
                </li>
                <li>
                  <Link href="#categories" className="hover:text-muted transition-colors">
                    Watches
                  </Link>
                </li>
                <li>
                  <Link href="#deals" className="hover:text-muted transition-colors">
                    Sale
                  </Link>
                </li>
                <li>
                  <Link href="#categories" className="hover:text-muted transition-colors">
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
                  <Link href="#why-us" className="hover:text-muted transition-colors">
                    My orders
                  </Link>
                </li>
                <li>
                  <Link href="#why-us" className="hover:text-muted transition-colors">
                    Returns
                  </Link>
                </li>
                <li>
                  <Link href="#newsletter" className="hover:text-muted transition-colors">
                    Contact us
                  </Link>
                </li>
                <li>
                  <Link href="#why-us" className="hover:text-muted transition-colors">
                    About us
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
                  <Link href="/" className="hover:text-muted transition-colors">
                    My account
                  </Link>
                </li>
                <li>
                  <Link href="/" className="hover:text-muted transition-colors">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link href="/" className="hover:text-muted transition-colors">
                    Cart
                  </Link>
                </li>
                <li>
                  <Link href="/" className="hover:text-muted transition-colors">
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
                <li>Lahore, Pakistan</li>
                <li>+92 300 0000000</li>
                <li className="text-muted">hello@sparkroot.pk</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <p>© 2026 SparkRoot, Everything Store. All rights reserved.</p>
          <p className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-yellow" aria-hidden="true" />
            <span>Cash on delivery available</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
