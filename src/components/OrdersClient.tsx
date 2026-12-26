"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { NotificationsButton } from "@/components/NotificationsButton";
import { PageHeader } from "@/components/PageHeader";
import { ProductThumb } from "@/components/ProductThumb";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useMounted } from "@/hooks/useMounted";
import { formatPKR } from "@/lib/format";
import { formatOptions, lineKey } from "@/lib/productOptions";
import { useOrdersStore } from "@/store/ordersStore";
import { useAdminStore } from "@/store/adminStore";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/store";

type TabFilter = "all" | "prog" | "done" | "cancelled";

function getOrderGroup(status: Order["status"]): TabFilter {
  if (status === "Delivered") return "done";
  if (status === "Cancelled") return "cancelled";
  return "prog";
}

function getDoneStepCount(status: Order["status"]): number {
  switch (status) {
    case "Pending":
      return 1;
    case "Confirmed":
      return 2;
    case "Dispatched":
      return 3;
    case "Delivered":
      return 4;
    default:
      return 1;
  }
}

export function OrdersClient() {
  const mounted = useMounted();
  const [tab, setTab] = useState<TabFilter>("all");
  // undefined = no choice made yet, so the newest order is open
  const [openIdState, setOpenId] = useState<string | null | undefined>();
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const orders = useOrdersStore((s) => s.orders);
  const syncOrderStatus = useOrdersStore((s) => s.syncOrderStatus);
  const products = useAdminStore((s) => s.products);
  const showToast = useToastStore((s) => s.showToast);

  const handleConfirmCancel = async () => {
    if (!cancelTargetId) return;
    setCancelling(true);
    try {
      await syncOrderStatus(cancelTargetId, "Cancelled");
      showToast(`Order ${cancelTargetId} cancelled`);
      setCancelTargetId(null);
    } catch {
      showToast(
        "This order could not be cancelled. It may already be confirmed.",
        "danger"
      );
      setCancelTargetId(null);
    } finally {
      setCancelling(false);
    }
  };

  const openId = openIdState === undefined ? orders[0]?.id : openIdState;

  const counts = useMemo(() => {
    if (!mounted) return { all: 0, prog: 0, done: 0, cancelled: 0 };
    return {
      all: orders.length,
      prog: orders.filter((o) => getOrderGroup(o.status) === "prog").length,
      done: orders.filter((o) => getOrderGroup(o.status) === "done").length,
      cancelled: orders.filter((o) => getOrderGroup(o.status) === "cancelled")
        .length,
    };
  }, [mounted, orders]);

  const filtered = useMemo(() => {
    if (!mounted) return [];
    if (tab === "all") return orders;
    return orders.filter((o) => getOrderGroup(o.status) === tab);
  }, [mounted, orders, tab]);

  const tabs: Array<{ key: TabFilter; label: string; count: number }> = [
    { key: "all", label: "All", count: counts.all },
    { key: "prog", label: "In progress", count: counts.prog },
    { key: "done", label: "Delivered", count: counts.done },
    { key: "cancelled", label: "Cancelled", count: counts.cancelled },
  ];

  const stepLabels = ["Order placed", "Confirmed", "Dispatched", "Delivered"];

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <Navbar />

      <main className="flex-1 pb-20">
        <PageHeader
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "My orders" },
          ]}
          title="Your orders"
          subtitle="Track what is on its way and see everything you have ordered."
        />

        <section className="mx-auto max-w-[1200px] px-6 pt-5 space-y-7">
          <NotificationsButton
            promptOnly
            className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-yellow text-[#0B0B0C] text-sm font-semibold"
          />

          {/* Tabs */}
          <div role="tablist" className="flex flex-wrap gap-2.5">
            {tabs.map((t) => {
              const selected = tab === t.key;
              return (
                <button
                  key={t.key}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setTab(t.key)}
                  className={cn(
                    "h-11 px-5 rounded-full border-[1.5px] text-sm font-semibold transition-all cursor-pointer",
                    selected
                      ? "bg-fg text-bg border-fg"
                      : "bg-transparent text-fg border-line hover:bg-tile"
                  )}
                >
                  {t.label}{" "}
                  <span className="opacity-70 font-medium">{t.count}</span>
                </button>
              );
            })}
          </div>

          {/* Orders List */}
          {!mounted ? null : filtered.length === 0 ? (
            <div className="rounded-[26px] border border-line bg-card p-10 text-center space-y-4">
              <p className="text-base text-muted">No orders here yet.</p>
              <Link
                href="/shop"
                className="inline-flex h-11 items-center px-6 rounded-full bg-accent text-accent-fg text-sm font-semibold"
              >
                Start shopping
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {filtered.map((order) => {
                const isOpen = openId === order.id;
                const doneSteps = getDoneStepCount(order.status);
                const formattedDate = new Date(
                  order.createdAt
                ).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                });

                return (
                  <article
                    key={order.id}
                    className="rounded-[26px] bg-card border border-line p-6 flex flex-col gap-5 animate-fade-up"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <span className="font-heading text-lg font-bold text-fg">
                          Order #{order.id}
                        </span>
                        <span className="text-sm text-muted">
                          Placed {formattedDate} · {formatPKR(order.total)} ·{" "}
                          {order.paymentMethod}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "px-3.5 py-1.5 rounded-full text-[13px] font-semibold",
                          order.status === "Delivered"
                            ? "bg-[#E8F0E2] text-[#3F6B2A] dark:bg-[#1A2916] dark:text-[#A5D97A]"
                            : order.status === "Cancelled"
                              ? "bg-tile text-danger"
                              : "bg-tile text-fg"
                        )}
                      >
                        {order.status}
                      </span>
                    </div>

                    {/* Items */}
                    <div className="flex flex-col gap-3">
                      {order.items.map((item) => {
                        const prod = products.find(
                          (p) => p.id === item.productId
                        );
                        return (
                          <div
                            key={`${order.id}-${lineKey(item)}`}
                            className="flex items-center gap-3.5"
                          >
                            <span className="relative overflow-hidden w-13 h-13 shrink-0 rounded-[14px] bg-tile grid place-items-center">
                              <ProductThumb
                                product={prod}
                                iconClassName="w-7 h-7 text-fg"
                              />
                            </span>
                            <span className="flex-1 min-w-0 truncate text-[15px] font-medium text-fg">
                              {item.name}
                              {formatOptions(item) && (
                                <span className="block truncate text-[13px] font-normal text-muted">
                                  {formatOptions(item)}
                                </span>
                              )}
                            </span>
                            <span className="text-sm text-muted whitespace-nowrap">
                              {item.quantity} pc · {formatPKR(item.price)}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Tracking Timeline */}
                    {isOpen && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-[20px] bg-tile animate-fade-up">
                        {stepLabels.map((label, idx) => {
                          const completed = idx < doneSteps;
                          return (
                            <div
                              key={label}
                              className="flex flex-col gap-2 px-2 py-1"
                            >
                              <span
                                className={cn(
                                  "w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold",
                                  completed
                                    ? "bg-accent text-accent-fg"
                                    : "bg-muted/30 text-muted"
                                )}
                              >
                                {completed ? (
                                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                                ) : (
                                  idx + 1
                                )}
                              </span>
                              <span className="text-sm font-semibold text-fg">
                                {label}
                              </span>
                              <span className="text-[13px] text-muted">
                                {completed ? "Completed" : "Pending"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenId(isOpen ? null : order.id)
                        }
                        className="h-11 px-5 rounded-full bg-accent text-accent-fg text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        {isOpen ? "Hide tracking" : "Track order"}
                      </button>
                      <Link
                        href="/returns"
                        className="inline-flex items-center h-11 px-5 rounded-full border-[1.5px] border-line text-sm font-semibold text-fg hover:bg-tile transition-colors"
                      >
                        Return an item
                      </Link>
                      <Link
                        href="/contact"
                        className="inline-flex items-center h-11 px-5 rounded-full border-[1.5px] border-line text-sm font-semibold text-fg hover:bg-tile transition-colors"
                      >
                        Need help?
                      </Link>
                      {order.status === "Pending" && (
                        <button
                          type="button"
                          onClick={() => setCancelTargetId(order.id)}
                          className="h-11 px-5 rounded-full border-[1.5px] border-danger text-sm font-semibold text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                        >
                          Cancel order
                        </button>
                      )}
                      {(order.status === "Confirmed" ||
                        order.status === "Dispatched") && (
                        <span className="inline-flex items-center h-11 px-4 rounded-full border border-line bg-tile text-xs sm:text-sm font-medium text-muted">
                          Do not cancel order yet
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />

      <ConfirmModal
        open={Boolean(cancelTargetId)}
        title={`Cancel order ${cancelTargetId ?? ""}?`}
        description="Are you sure you want to cancel this order? Reserved stock will be restored."
        confirmLabel="Cancel order"
        variant="danger"
        icon="alert"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => !cancelling && setCancelTargetId(null)}
      />
    </div>
  );
}
