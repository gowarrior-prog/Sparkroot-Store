"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShoppingBag } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PageHeader } from "@/components/PageHeader";
import { CartItemRow } from "@/components/CartItemRow";
import { OrderSummaryCard } from "@/components/OrderSummaryCard";
import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/useMounted";
import { formatPKR } from "@/lib/format";
import { calculateCartTotals } from "@/lib/calculations";
import { formatOptions } from "@/lib/productOptions";
import { useAdminStore } from "@/store/adminStore";
import { useCartStore } from "@/store/cartStore";
import { useToastStore } from "@/store/toastStore";

export function CartClient() {
  const mounted = useMounted();

  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  const products = useAdminStore((s) => s.products);
  const settings = useAdminStore((s) => s.settings);
  const showToast = useToastStore((s) => s.showToast);

  const {
    lines,
    itemCount,
    subtotal,
    deliveryFee,
    total,
    remainingForFree,
    freeProgressPct: progressPct,
  } = useMemo(
    () =>
      mounted
        ? calculateCartTotals(items, products, settings)
        : {
            lines: [],
            itemCount: 0,
            subtotal: 0,
            deliveryFee: 0,
            total: 0,
            remainingForFree: 0,
            freeProgressPct: 0,
          },
    [items, mounted, products, settings]
  );

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <Navbar />

      <main className="flex-1 pb-20">
        <PageHeader
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Cart" },
          ]}
          title="Your cart"
          rightText={
            mounted
              ? `${itemCount} ${itemCount === 1 ? "item" : "items"}`
              : undefined
          }
        />

        <section className="mx-auto max-w-[1200px] px-6 pt-5 min-h-[520px]">
          {!mounted ? null : lines.length === 0 ? (
            <div className="flex flex-col items-center gap-5 py-16 text-center animate-fade-up">
              <div className="w-28 h-28 rounded-full bg-tile grid place-items-center text-fg">
                <ShoppingBag className="h-11 w-11" />
              </div>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-fg">
                Your cart is empty
              </h2>
              <p className="max-w-[340px] text-base leading-relaxed text-muted">
                Add something you like and it will show up here.
              </p>
              <Link href="/shop">
                <Button size="lg">Browse products</Button>
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap gap-10 items-start">
              {/* Cart Items & Free Delivery Bar */}
              <div className="flex-[2_1_520px] min-w-0 flex flex-col gap-6">
                <div className="flex flex-col gap-3 p-5 sm:px-6 rounded-[20px] bg-tile">
                  <span className="text-[15px] font-medium text-fg">
                    {remainingForFree === 0
                      ? "You have free delivery on this order."
                      : `Add ${formatPKR(remainingForFree)} more to get free delivery.`}
                  </span>
                  <div className="h-2 rounded-full bg-line overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="border-t border-line">
                  {lines.map(({ key, product, quantity, color, size }) => (
                    <CartItemRow
                      key={key}
                      product={product}
                      options={formatOptions({ color, size })}
                      quantity={quantity}
                      onDecrement={() =>
                        updateQuantity(key, quantity - 1, product.stock)
                      }
                      onIncrement={() =>
                        updateQuantity(key, quantity + 1, product.stock)
                      }
                      onRemove={() => {
                        removeItem(key);
                        showToast(`Removed ${product.name} from cart`);
                      }}
                    />
                  ))}
                </div>

                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 text-[15px] font-semibold text-fg hover:underline self-start"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Continue shopping</span>
                </Link>
              </div>

              {/* Order Summary Sidebar */}
              <OrderSummaryCard
                className="flex-[1_1_320px] min-w-0"
                subtotal={subtotal}
                deliveryFee={deliveryFee}
                total={total}
                footer={
                  <div className="flex flex-col gap-4 pt-1">
                    <Link
                      href="/checkout"
                      className="flex items-center justify-center gap-2.5 h-14 rounded-full bg-accent text-accent-fg text-base font-semibold hover:opacity-90 active:scale-[0.98] transition-all"
                    >
                      <span>Checkout</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>

                    <span className="text-[13px] leading-relaxed text-muted text-center">
                      Cash on delivery available. Easy returns within 7 days.
                    </span>
                  </div>
                }
              />
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
