import { NextResponse } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __sparkRateLimit?: Map<string, Bucket>;
};
const buckets = (globalForRateLimit.__sparkRateLimit ??= new Map());
const MAX_BUCKETS = 10_000;

/**
 * Limits requests per IP address. Returns a 429 response when over the limit.
 * Counts live in this server instance's memory, so with several instances the
 * real limit is higher. Use a platform firewall rule for a strict limit.
 */
export function rateLimit(
  req: Request,
  name: string,
  limit: number,
  windowSeconds: number
): NextResponse | null {
  const ip =
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const key = `${name}:${ip}`;
  const now = Date.now();

  if (buckets.size >= MAX_BUCKETS) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    if (buckets.size >= MAX_BUCKETS) buckets.clear();
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return null;
  }
  bucket.count += 1;
  if (bucket.count <= limit) return null;

  return NextResponse.json(
    { error: "Too many attempts. Please wait a few minutes and try again." },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.ceil((bucket.resetAt - now) / 1000)),
      },
    }
  );
}
