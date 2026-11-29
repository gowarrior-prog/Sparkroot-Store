import React from "react";
import { formatPKR } from "@/lib/format";
import { cn } from "@/lib/utils";

interface OrderSummaryCardProps {
  title?: string;
  subtotal: number;
  discount?: number;
  discountLabel?: string;
  deliveryFee: number;
  total: number;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function OrderSummaryCard({
  title = "Order summary",
  subtotal,
  discount = 0,
  discountLabel = "Discount",
  deliveryFee,
  total,
  children,
  footer,
  className,
}: OrderSummaryCardProps) {
  return (
    <aside
      className={cn(
        "flex flex-col gap-5 p-7 rounded-[28px] bg-card border border-line",
        className
      )}
    >
      <h2 className="font-heading text-2xl font-bold tracking-tight text-fg">
        {title}
      </h2>

      {children}

      <div className="flex flex-col gap-3 text-[15px] tabular-nums">
        <div className="flex justify-between">
          <span className="text-muted">Subtotal</span>
          <span className="text-fg font-medium">{formatPKR(subtotal)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between">
            <span className="text-muted">{discountLabel}</span>
            <span className="text-fg font-medium">-{formatPKR(discount)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-muted">Delivery</span>
          <span className="text-fg font-medium">
            {deliveryFee === 0 ? "Free" : formatPKR(deliveryFee)}
          </span>
        </div>
      </div>

      <div className="flex justify-between items-baseline pt-4 border-t border-line">
        <span className="text-base font-semibold text-fg">Total</span>
        <span className="text-[26px] font-bold tabular-nums text-fg">
          {formatPKR(total)}
        </span>
      </div>

      {footer}
    </aside>
  );
}
