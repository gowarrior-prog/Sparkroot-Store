import type { Product } from "@/types/store";

/** The colour and size a customer picked for one cart or order line. */
export interface ChosenOptions {
  color?: string;
  size?: string;
}

type WithOptions = Pick<Product, "colors" | "sizes">;

/** Drops options the product no longer has, and fills in the only choice. */
export function resolveOptions(
  product: WithOptions,
  chosen: ChosenOptions
): ChosenOptions {
  const pick = (available: string[], value?: string) =>
    available.length === 1
      ? available[0]
      : available.find((name) => name === value);
  return {
    color: pick((product.colors ?? []).map((c) => c.name), chosen.color),
    size: pick(product.sizes ?? [], chosen.size),
  };
}

/** What the customer still has to choose, or null when nothing is missing. */
export function missingOption(
  product: WithOptions,
  chosen: ChosenOptions
): "colour" | "size" | null {
  const resolved = resolveOptions(product, chosen);
  if (product.colors?.length && !resolved.color) return "colour";
  if (product.sizes?.length && !resolved.size) return "size";
  return null;
}

/** For example "Black · M". Empty when the line has no options. */
export function formatOptions({ color, size }: ChosenOptions): string {
  return [color, size].filter(Boolean).join(" · ");
}

/** The same product in another colour or size is a separate line. */
export function lineKey(line: { productId: string } & ChosenOptions): string {
  return JSON.stringify([line.productId, line.color ?? "", line.size ?? ""]);
}
