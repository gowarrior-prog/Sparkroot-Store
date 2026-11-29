import DOMPurify from "isomorphic-dompurify";

/**
 * Strips all HTML/script payloads on the client/SSR using isomorphic-dompurify.
 */
export function sanitizeClientText(input: string): string {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  }).trim();
}

/**
 * Sanitizes rich HTML for safe rendering where HTML formatting is explicitly needed.
 */
export function sanitizeClientHtml(input: string): string {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ["b", "i", "em", "strong", "p", "br", "ul", "ol", "li"],
    ALLOWED_ATTR: [],
  });
}
