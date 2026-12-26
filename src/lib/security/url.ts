const SAFE_HTTP_PROTOCOLS = new Set(["http:", "https:"]);
const SAFE_IMAGE_DATA_PREFIXES = [
  "data:image/webp;base64,",
  "data:image/png;base64,",
  "data:image/jpeg;base64,",
  "data:image/jpg;base64,",
];

/**
 * Validates navigation/redirect URLs, allowing only relative "/" paths
 * (excluding protocol-relative "//") or http/https URLs.
 * Blocks javascript:, data:, vbscript:, etc.
 */
export function sanitizeSafeUrl(
  rawUrl: string | undefined | null,
  fallback = "/"
): string {
  if (!rawUrl) return fallback;
  const trimmed = rawUrl.replace(/[\u0000-\u001F\u007F\s]/g, "");
  if (!trimmed) return fallback;

  // Browsers read "/\\host" as "//host", which would leave this site
  if (/^\/(?![/\\])/.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith("#")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (SAFE_HTTP_PROTOCOLS.has(parsed.protocol)) {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }

  return fallback;
}

/**
 * Validates image src values. Allows relative "/" paths, http/https URLs,
 * and safe raster base64 data URLs (webp/png/jpeg). Blocks SVG/HTML data URLs
 * and javascript: URIs.
 */
export function sanitizeImageSrc(
  rawSrc: string | undefined | null
): string | null {
  if (!rawSrc) return null;
  const trimmed = rawSrc.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (SAFE_IMAGE_DATA_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return trimmed;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (SAFE_HTTP_PROTOCOLS.has(parsed.protocol)) {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}
