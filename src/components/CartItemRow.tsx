"use client";

import React from "react";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { ProductThumb } from "@/components/ProductThumb";
import { formatPKR } from "@/lib/format";
import type { Product } from "@/types/store";

interface CartItemRowProps {
  product: Product;
  options?: string;
  quantity: number;
  onDecrement: () => void;
  onIncrement: () => void;
  onRemove: () => void;
}

export function CartItemRow({
  product,
  options,
  quantity,
  onDecrement,
  onIncrement,
  onRemove,
}: CartItemRowProps) {
  return (
    <div className="flex gap-5 items-center py-5 border-b border-line animate-fade-up">
      <Link
        href={`/product/${product.id}`}
        aria-label={`View ${product.name}`}
        className="relative overflow-hidden shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-[20px] bg-tile grid place-items-center border border-line/40 hover:border-fg/30 transition-colors"
      >
        <ProductThumb product={product} iconClassName="w-14 h-14 text-fg" />
      </Link>

      <div className="flex-1 min-w-0 flex flex-wrap gap-4 sm:gap-6 items-center justify-between">
        <div className="min-w-[140px] flex flex-col gap-1">
          <Link
            href={`/product/${product.id}`}
            className="font-heading text-[17px] font-semibold text-fg hover:underline"
          >
            {product.name}
          </Link>
          <span className="text-sm text-muted">
            {options || product.category}
          </span>
          <span className="text-sm text-muted tabular-nums">
            {formatPKR(product.price)} each
          </span>
        </div>

        <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:gap-5">
          <div className="flex items-center gap-0.5 h-12 px-1 rounded-full border-[1.5px] border-line bg-card">
            <button
              type="button"
              onClick={onDecrement}
              aria-label={`Decrease quantity of ${product.name}`}
              className="w-10 h-10 rounded-full grid place-items-center text-fg hover:bg-tile transition-colors cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span
              aria-live="polite"
              className="min-w-[28px] text-center text-[15px] font-semibold tabular-nums text-fg"
            >
              {quantity}
            </span>
            <button
              type="button"
              onClick={onIncrement}
              disabled={quantity >= product.stock}
              aria-label={`Increase quantity of ${product.name}`}
              className="w-10 h-10 rounded-full grid place-items-center text-fg hover:bg-tile transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <span className="hidden sm:block min-w-[96px] text-right text-[17px] font-semibold tabular-nums text-fg">
            {formatPKR(product.price * quantity)}
          </span>

          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${product.name}`}
            className="w-11 h-11 rounded-full grid place-items-center text-muted hover:text-danger hover:bg-tile transition-colors cursor-pointer"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
