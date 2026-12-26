"use client";

import React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, Moon, Sun } from "lucide-react";
import { Logo } from "@/components/Logo";
import { NotificationsButton } from "@/components/NotificationsButton";
import { useMounted } from "@/hooks/useMounted";
import { formatPKR } from "@/lib/format";
import { useOrdersStore } from "@/store/ordersStore";
import { useThemeStore } from "@/store/themeStore";
import { cn } from "@/lib/utils";

const STATUS_STEPS = [
  { title: "Order placed", sub: "Today", done: true },
  { title: "Packed", sub: "Within 24 hours", done: false },
  { title: "On the way", sub: "With our courier", done: false },
  { title: "Delivered", sub: "At your door", done: false },
];

export function SuccessClient() {
  const searchParams = useSearchParams();
  const orderIdParam = searchParams.get("order");

  const mounted = useMounted();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const orders = useOrdersStore((s) => s.orders);

  const order = mounted
    ? orderIdParam
      ? orders.find((o) => o.id === orderIdParam)
      : orders[0]
    : undefined;

  const displayOrderId = order?.id ?? orderIdParam;

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <header className="border-b border-line bg-bg">
        <div className="mx-auto max-w-[1200px] px-6 h-[72px] flex items-center justify-between gap-4">
          <Link href="/" aria-label="SparkRoot, home">
            <Logo size="sm" subtitle="EVERYTHING STORE" />
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Switch light or dark theme"
            className="w-11 h-11 rounded-full grid place-items-center text-fg hover:bg-tile transition-colors cursor-pointer"
          >
            {mounted && theme === "sparkroot-dark" ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-[1200px] px-6 py-16 sm:py-20 flex flex-col items-center gap-10 text-center">
          {/* Check Badge + Heading */}
          <div className="flex flex-col items-center gap-5 animate-fade-up">
            <div className="w-28 h-28 rounded-full bg-tile grid place-items-center">
              <svg
                viewBox="0 0 100 100"
                width="76"
                height="76"
                aria-hidden="true"
                className="fill-none stroke-accent"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="50" cy="50" r="42" className="opacity-25" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  style={{
                    transform: "rotate(-90deg)",
                    transformOrigin: "50% 50%",
                  }}
                />
                <path d="M32 52l13 13 24-28" />
              </svg>
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl lg:text-[64px] font-bold tracking-tight leading-none text-fg max-w-2xl">
              Thank you, your order is placed
            </h1>

            <p className="max-w-[460px] text-base sm:text-[17px] leading-relaxed text-muted">
              We have recorded your order details.
              {displayOrderId && (
                <>
                  {" "}
                  Order number{" "}
                  <span className="text-fg font-semibold">
                    #{displayOrderId}
                  </span>
                </>
              )}
            </p>
          </div>

          <NotificationsButton
            promptOnly
            className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-yellow text-[#0B0B0C] text-sm font-semibold"
          />

          {/* 3 Summary Cards */}
          <div className="w-full max-w-[880px] grid grid-cols-1 sm:grid-cols-3 gap-4 text-left animate-fade-up">
            <div className="flex flex-col gap-1.5 p-6 rounded-[22px] bg-card border border-line">
              <span className="text-xs font-semibold tracking-[0.1em] uppercase text-muted">
                Arrives
              </span>
              <span className="font-heading text-[22px] font-bold tracking-tight text-fg">
                Within 7 days
              </span>
            </div>

            <div className="flex flex-col gap-1.5 p-6 rounded-[22px] bg-card border border-line">
              <span className="text-xs font-semibold tracking-[0.1em] uppercase text-muted">
                Payment
              </span>
              <span className="font-heading text-[22px] font-bold tracking-tight text-fg inline-flex items-center gap-2">
                <span>Cash on delivery</span>
                <span
                  className="h-1.5 w-1.5 rounded-full bg-yellow"
                  aria-hidden="true"
                />
              </span>
            </div>

            <div className="flex flex-col gap-1.5 p-6 rounded-[22px] bg-card border border-line">
              <span className="text-xs font-semibold tracking-[0.1em] uppercase text-muted">
                Total
              </span>
              <span className="font-heading text-[22px] font-bold tracking-tight tabular-nums text-fg">
                {order ? formatPKR(order.total) : "—"}
              </span>
            </div>
          </div>

          {/* Order Status Timeline */}
          <div className="w-full max-w-[880px] flex flex-col gap-5 p-7 rounded-[24px] bg-tile text-left animate-fade-up">
            <span className="text-[15px] font-semibold text-fg">
              Order status
            </span>
            <div className="relative h-1.5 rounded-full bg-line overflow-hidden">
              <div className="h-full w-[16%] rounded-full bg-accent" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
              {STATUS_STEPS.map((st) => (
                <div key={st.title} className="flex gap-3 items-start">
                  <span
                    className={cn(
                      "shrink-0 w-6 h-6 rounded-full border-2 grid place-items-center mt-0.5",
                      st.done
                        ? "border-accent bg-accent text-accent-fg"
                        : "border-muted bg-transparent"
                    )}
                  >
                    {st.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[15px] font-semibold text-fg">
                      {st.title}
                    </span>
                    <span className="text-[13px] text-muted">{st.sub}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CTAs */}
          <div className="flex flex-wrap gap-3 justify-center animate-fade-up">
            <Link
              href="/orders"
              className="inline-flex items-center gap-2.5 h-[54px] px-7 rounded-full bg-accent text-accent-fg text-base font-semibold hover:opacity-90 active:scale-[0.98] transition-all"
            >
              <span>Track my order</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center h-[54px] px-7 rounded-full border-[1.5px] border-fg text-base font-semibold text-fg hover:bg-tile active:scale-[0.98] transition-all"
            >
              Continue shopping
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-[1200px] px-6 py-7 flex flex-wrap justify-between gap-3 text-[13px] text-muted">
          <span>© 2026 SparkRoot, Everything Store. All rights reserved.</span>
          <span className="flex gap-5">
            <Link href="/shop" className="hover:underline">
              Shop
            </Link>
            <Link href="/cart" className="hover:underline">
              Cart
            </Link>
            <Link href="/login" prefetch={false} className="hover:underline">
              Account
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
