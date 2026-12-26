"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Banknote, Lock, Moon, Sun } from "lucide-react";
import { Logo } from "@/components/Logo";
import { PageHeader } from "@/components/PageHeader";
import { OrderSummaryCard } from "@/components/OrderSummaryCard";
import { ProductThumb } from "@/components/ProductThumb";
import { formatPKR } from "@/lib/format";
import { calculateCartTotals } from "@/lib/calculations";
import {
  missingOption,
  resolveOptions,
  type ChosenOptions,
} from "@/lib/productOptions";
import { useMounted } from "@/hooks/useMounted";
import { useZodForm } from "@/hooks/useZodForm";
import { checkoutSchema, type CheckoutInput } from "@/lib/schemas";
import { useAdminStore } from "@/store/adminStore";
import { useCartStore } from "@/store/cartStore";
import { startGuestAlerts } from "@/store/alertsStore";
import { useOrdersStore } from "@/store/ordersStore";
import { useThemeStore } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";
import type { CartItem } from "@/types/store";

function OptionSelect({
  label,
  productName,
  options,
  value,
  showError,
  onChange,
}: {
  label: string;
  productName: string;
  options: string[];
  value?: string;
  showError: boolean;
  onChange: (value: string) => void;
}) {
  if (options.length === 0) return null;
  return (
    <select
      aria-label={`${label} for ${productName}`}
      aria-invalid={showError && !value}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "h-9 max-w-full rounded-[10px] border-[1.5px] bg-card px-2 text-[13px] text-fg focus:outline-none focus:border-fg cursor-pointer",
        showError && !value ? "border-danger" : "border-line"
      )}
    >
      <option value="" disabled>
        {label}
      </option>
      {[...new Set(options)].map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  );
}

export function CheckoutClient() {
  const router = useRouter();
  const mounted = useMounted();

  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);

  const products = useAdminStore((s) => s.products);
  const settings = useAdminStore((s) => s.settings);
  const addOrder = useOrdersStore((s) => s.addOrder);
  const showToast = useToastStore((s) => s.showToast);

  // Not window.location: it still holds the previous page's address while
  // this page first renders after a click on "Buy now"
  const searchParams = useSearchParams();
  const buyNowItem = useMemo<CartItem | null>(() => {
    const buyNowId = searchParams.get("buyNow");
    if (!buyNowId) return null;
    const qtyRaw = Number(searchParams.get("qty") || "1");
    return {
      productId: buyNowId,
      color: searchParams.get("color") ?? undefined,
      size: searchParams.get("size") ?? undefined,
      quantity: Number.isFinite(qtyRaw) && qtyRaw > 0 ? Math.floor(qtyRaw) : 1,
    };
  }, [searchParams]);

  const form = useZodForm<CheckoutInput>({
    schema: checkoutSchema,
    initialValues: {
      fullName: "",
      phone: "",
      email: "",
      city: "",
      address: "",
      notes: "",
      paymentMethod: "COD",
    },
  });

  const checkoutItems = useMemo(
    () => (buyNowItem ? [buyNowItem] : items),
    [buyNowItem, items]
  );

  // Colours and sizes picked here, for lines added without choosing
  const [picked, setPicked] = useState<Record<string, ChosenOptions>>({});
  const [showMissing, setShowMissing] = useState(false);

  const { lines: cartLines, subtotal, deliveryFee, total } = useMemo(
    () =>
      mounted
        ? calculateCartTotals(checkoutItems, products, settings)
        : {
          lines: [],
          subtotal: 0,
          deliveryFee: 0,
          total: 0,
        },
    [checkoutItems, mounted, products, settings]
  );
  const lines = cartLines.map((l) => ({
    ...l,
    ...resolveOptions(l.product, { ...l, ...picked[l.key] }),
  }));

  const onSubmit = form.handleSubmit(async (data) => {
    if (lines.length === 0) {
      showToast("Your cart is empty", "danger");
      return;
    }
    for (const line of lines) {
      const missing = missingOption(line.product, line);
      if (missing) {
        setShowMissing(true);
        showToast(`Choose a ${missing} for ${line.product.name}`, "danger");
        document
          .getElementById("checkout-items")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    }

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          items: lines.map((l) => ({
            productId: l.product.id,
            quantity: l.quantity,
            color: l.color,
            size: l.size,
          })),
        }),
      });
      const raw = await res.text();
      let json: {
        order?: Parameters<typeof addOrder>[0];
        error?: string;
      } = {};
      try {
        json = JSON.parse(raw);
      } catch {
        json = {};
      }
      if (!res.ok || !json.order) {
        showToast(
          json.error || `Could not place order (HTTP ${res.status})`,
          "danger"
        );
        return;
      }

      addOrder(json.order);
      startGuestAlerts();
      if (!buyNowItem) {
        clearCart();
      }
      showToast(`Order ${json.order.id} placed!`);
      router.push(`/success?order=${json.order.id}`);
    } catch {
      showToast("Network error placing order", "danger");
    }
  });

  const inputClass = (hasError?: boolean) =>
    cn(
      "w-full h-[50px] rounded-[14px] border-[1.5px] bg-card px-4 text-[15px] text-fg placeholder:text-muted transition-colors focus:outline-none focus:border-fg",
      hasError ? "border-danger" : "border-line hover:border-muted"
    );

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      {/* Minimal Secure Checkout Header */}
      <header className="border-b border-line bg-bg">
        <div className="mx-auto max-w-[1200px] px-6 h-[72px] flex items-center justify-between gap-4">
          <Link href="/" aria-label="SparkRoot, home">
            <Logo size="sm" subtitle="EVERYTHING STORE" />
          </Link>

          <span className="flex items-center gap-2 text-sm text-muted">
            <Lock className="h-4 w-4" />
            <span>Secure checkout</span>
          </span>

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

      <main className="flex-1 pb-20">
        <PageHeader
          breadcrumbs={[
            { label: "Cart", href: "/cart" },
            { label: "Checkout" },
          ]}
          title="Checkout"
        />

        <section className="mx-auto max-w-[1200px] px-6 pt-5">
          {mounted && lines.length === 0 ? (
            <div className="rounded-[28px] border border-line bg-card p-10 text-center space-y-4">
              <p className="font-heading text-xl font-semibold text-fg">
                Your cart is empty
              </p>
              <p className="text-sm text-muted">
                Add items to your cart before checking out.
              </p>
              <Link
                href="/shop"
                className="inline-flex h-11 items-center px-6 rounded-full bg-accent text-accent-fg text-sm font-semibold"
              >
                Browse products
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap gap-12 items-start">
              {/* Checkout Form */}
              <form
                id="checkout-form"
                onSubmit={onSubmit}
                noValidate
                className="flex-[2_1_480px] min-w-0 flex flex-col gap-10 animate-fade-up"
              >
                {/* What is being bought */}
                <div
                  id="checkout-items"
                  className="flex flex-col gap-4 p-5 rounded-[22px] border border-line bg-card"
                >
                  {lines.map(({ key, product, quantity, color, size }) => (
                    <div key={key} className="flex items-center gap-4">
                      <div className="relative shrink-0 w-20 h-20 rounded-[16px] bg-tile grid place-items-center">
                        <ProductThumb
                          product={product}
                          iconClassName="w-10 h-10 text-fg"
                        />
                        <span className="absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1.5 rounded-full bg-fg text-bg text-xs font-semibold grid place-items-center">
                          {quantity}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-[15px] font-semibold text-fg">
                          {product.name}
                        </p>
                        <p className="text-[13px] text-muted">
                          {product.category}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          <OptionSelect
                            label="Colour"
                            productName={product.name}
                            options={(product.colors ?? []).map((c) => c.name)}
                            value={color}
                            showError={showMissing}
                            onChange={(value) =>
                              setPicked((prev) => ({
                                ...prev,
                                [key]: { ...prev[key], color: value },
                              }))
                            }
                          />
                          <OptionSelect
                            label="Size"
                            productName={product.name}
                            options={product.sizes ?? []}
                            value={size}
                            showError={showMissing}
                            onChange={(value) =>
                              setPicked((prev) => ({
                                ...prev,
                                [key]: { ...prev[key], size: value },
                              }))
                            }
                          />
                        </div>
                      </div>
                      <span className="text-[15px] font-medium tabular-nums text-fg">
                        {formatPKR(product.price * quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Delivery details, the required ones first */}
                <fieldset className="space-y-4">
                  <legend className="font-heading text-[22px] font-bold tracking-tight text-fg mb-2">
                    Delivery details
                  </legend>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label htmlFor="fullName" className="text-sm font-semibold">
                        Full name
                      </label>
                      <input
                        id="fullName"
                        name="fullName"
                        autoComplete="name"
                        type="text"
                        value={form.values.fullName}
                        onChange={form.onChange}
                        onBlur={form.onBlur}
                        placeholder="Your full name"
                        className={inputClass(Boolean(form.errors.fullName))}
                      />
                      {form.errors.fullName && (
                        <span className="text-xs text-danger">
                          {form.errors.fullName}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <label htmlFor="phone" className="text-sm font-semibold">
                        Phone
                      </label>
                      <input
                        id="phone"
                        name="phone"
                        autoComplete="tel"
                        type="tel"
                        value={form.values.phone}
                        onChange={form.onChange}
                        onBlur={form.onBlur}
                        placeholder="Enter phone number"
                        className={inputClass(Boolean(form.errors.phone))}
                      />
                      {form.errors.phone && (
                        <span className="text-xs text-danger">
                          {form.errors.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="address" className="text-sm font-semibold">
                      Address
                    </label>
                    <input
                      id="address"
                      name="address"
                      autoComplete="street-address"
                      type="text"
                      value={form.values.address}
                      onChange={form.onChange}
                      onBlur={form.onBlur}
                      placeholder="House, street, area"
                      className={inputClass(Boolean(form.errors.address))}
                    />
                    {form.errors.address && (
                      <span className="text-xs text-danger">
                        {form.errors.address}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label htmlFor="city" className="text-sm font-semibold">
                        City
                      </label>
                      <input
                        id="city"
                        name="city"
                        autoComplete="address-level2"
                        type="text"
                        placeholder="Enter your city"
                        value={form.values.city}
                        onChange={form.onChange}
                        onBlur={form.onBlur}
                        className={inputClass(Boolean(form.errors.city))}
                      />
                      {form.errors.city && (
                        <span className="text-xs text-danger">
                          {form.errors.city}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <label htmlFor="email" className="text-sm font-semibold">
                        Email (optional)
                      </label>
                      <input
                        id="email"
                        name="email"
                        autoComplete="email"
                        type="email"
                        value={form.values.email ?? ""}
                        onChange={form.onChange}
                        onBlur={form.onBlur}
                        placeholder="name@example.com"
                        className={inputClass(Boolean(form.errors.email))}
                      />
                      {form.errors.email && (
                        <span className="text-xs text-danger">
                          {form.errors.email}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="notes" className="text-sm font-semibold">
                      Delivery notes (optional)
                    </label>
                    <input
                      id="notes"
                      name="notes"
                      autoComplete="off"
                      type="text"
                      value={form.values.notes ?? ""}
                      onChange={form.onChange}
                      onBlur={form.onBlur}
                      placeholder="Landmark or call before arriving"
                      className={inputClass(Boolean(form.errors.notes))}
                    />
                    {form.errors.notes && (
                      <span className="text-xs text-danger">
                        {form.errors.notes}
                      </span>
                    )}
                  </div>
                </fieldset>

                {/* Payment (Cash on Delivery) */}
                <fieldset className="space-y-4">
                  <legend className="font-heading text-[22px] font-bold tracking-tight text-fg mb-2">
                    Payment
                  </legend>
                  <div className="flex items-center gap-3.5 min-h-[72px] p-4 rounded-[18px] border-2 border-fg bg-card">
                    <Banknote className="h-6 w-6 shrink-0 text-fg" />
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[15px] font-semibold inline-flex items-center gap-2">
                        <span>Cash on delivery</span>
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-yellow"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="text-[13px] text-muted">
                        Pay in cash when your order arrives
                      </span>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-muted">
                    Keep the exact amount ready if you can. You will pay the
                    courier when your order arrives.
                  </p>
                </fieldset>
              </form>

              {/* Order Summary Sidebar */}
              <OrderSummaryCard
                title="Total"
                className="flex-[1_1_340px] min-w-0 animate-fade-up"
                subtotal={subtotal}
                deliveryFee={deliveryFee}
                total={total}
                footer={
                  <div className="flex flex-col gap-3 pt-1">
                    <button
                      type="submit"
                      form="checkout-form"
                      disabled={form.isSubmitting}
                      className="flex items-center justify-center gap-2.5 h-14 rounded-full bg-accent text-accent-fg text-base font-semibold hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                    >
                      <span>Place order</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <Link
                      href={buyNowItem ? "/shop" : "/cart"}
                      className="text-center text-sm text-muted hover:underline"
                    >
                      {buyNowItem ? "Continue shopping" : "Back to cart"}
                    </Link>
                  </div>
                }
              />
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-[1200px] px-6 py-7 flex flex-wrap justify-between gap-3 text-[13px] text-muted">
          <span>© 2026 SparkRoot, Everything Store. All rights reserved.</span>
          <span className="flex gap-5">
            <Link href="/returns" className="hover:underline">
              Returns
            </Link>
            <Link href="/contact" className="hover:underline">
              Help
            </Link>
            <Link href="/shop" className="hover:underline">
              Shop
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
