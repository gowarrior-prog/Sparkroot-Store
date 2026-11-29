"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShoppingBag } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PageHeader } from "@/components/PageHeader";
import { CartItemRow } from "@/components/CartItemRow";
import { OrderSummaryCard } from "@/components/OrderSummaryCard";
import { Button } from "@/components/ui/button";
import { formatPKR } from "@/lib/format";
import { calculateCartTotals } from "@/lib/calculations";
import { useAdminStore } from "@/store/adminStore";
import { useCartStore } from "@/store/cartStore";
import { useToastStore } from "@/store/toastStore";

export function CartClient() {
  const [mounted, setMounted] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [promoMsg, setPromoMsg] = useState("");

  const items = useCartStore((s) => s.items);
  const couponCode = useCartStore((s) => s.couponCode);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const applyCoupon = useCartStore((s) => s.applyCoupon);

  const products = useAdminStore((s) => s.products);
  const coupons = useAdminStore((s) => s.coupons);
  const settings = useAdminStore((s) => s.settings);
  const showToast = useToastStore((s) => s.showToast);

  useEffect(() => {
    setMounted(true);
    if (couponCode) setPromoInput(couponCode);
  }, [couponCode]);

  const {
    lines,
    itemCount,
    subtotal,
    activeCoupon,
    discount,
    deliveryFee,
    total,
    remainingForFree,
    freeProgressPct: progressPct,
  } = useMemo(
    () =>
      mounted
        ? calculateCartTotals(items, products, couponCode, coupons, settings)
        : {
            lines: [],
            itemCount: 0,
            subtotal: 0,
            activeCoupon: null,
            discount: 0,
            deliveryFee: 0,
            total: 0,
            remainingForFree: 0,
            freeProgressPct: 0,
          },
    [couponCode, coupons, items, mounted, products, settings]
  );

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      applyCoupon(null);
      setPromoMsg("");
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (!found) {
      setPromoMsg("Invalid or expired promo code. Try SPARK10.");
      return;
    }
    if (subtotal < found.minOrder) {
      setPromoMsg(
        `Minimum order of ${formatPKR(found.minOrder)} required for ${found.code}.`
      );
      return;
    }
    applyCoupon(found.code);
    setPromoMsg(`${found.code} applied (${found.discountPercent}% off).`);
    showToast(`Promo ${found.code} applied`);
  };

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
                  {lines.map(({ product, quantity }) => (
                    <CartItemRow
                      key={product.id}
                      product={product}
                      quantity={quantity}
                      onDecrement={() =>
                        updateQuantity(product.id, quantity - 1)
                      }
                      onIncrement={() =>
                        updateQuantity(product.id, quantity + 1)
                      }
                      onRemove={() => {
                        removeItem(product.id);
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
                discount={discount}
                discountLabel={
                  activeCoupon
                    ? `Discount (${activeCoupon.discountPercent}%)`
                    : "Discount"
                }
                deliveryFee={deliveryFee}
                total={total}
                footer={
                  <div className="flex flex-col gap-4 pt-1">
                    <div className="flex flex-col gap-2">
                      <label
                        htmlFor="promo"
                        className="text-sm font-semibold text-fg"
                      >
                        Promo code
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="promo"
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value)}
                          placeholder="Try SPARK10"
                          className="flex-1 min-w-0 h-12 rounded-[14px] border-[1.5px] border-line bg-bg px-4 text-[15px] text-fg placeholder:text-muted focus:outline-none focus:border-fg"
                        />
                        <button
                          type="button"
                          onClick={handleApplyPromo}
                          className="h-12 px-5 rounded-[14px] bg-fg text-bg text-[15px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                      {promoMsg && (
                        <span
                          role="status"
                          className="text-[13px] text-muted"
                        >
                          {promoMsg}
                        </span>
                      )}
                    </div>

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
