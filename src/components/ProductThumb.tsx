import React from "react";
import Image from "next/image";
import { ProductArt } from "@/components/ProductArt";
import { sanitizeImageSrc } from "@/lib/security/url";
import type { Product } from "@/types/store";

/** The product's photo, or its drawing when it has none. Fills its parent. */
export function ProductThumb({
  product,
  iconClassName,
}: {
  product: Pick<Product, "name" | "images" | "svgKey"> | undefined;
  iconClassName: string;
}) {
  const src = sanitizeImageSrc(product?.images?.[0]);
  if (!src) {
    return (
      <ProductArt
        svgKey={product?.svgKey ?? "aero-watch"}
        className={iconClassName}
      />
    );
  }
  return (
    <Image
      src={src}
      alt={product?.name ?? ""}
      fill
      sizes="112px"
      unoptimized={src.startsWith("data:")}
      className="object-cover rounded-[inherit]"
    />
  );
}
