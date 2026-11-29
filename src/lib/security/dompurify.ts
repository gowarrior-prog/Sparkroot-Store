import sanitizeHtml from "sanitize-html";

/**
 * Strips all HTML/script payloads on client, SSR, and API schemas without jsdom.
 */
export function sanitizeClientText(input: string): string {
  return sanitizeHtml(input, {
    allowedTags: [],
    allowedAttributes: {},
    disallowedTagsMode: "discard",
  })
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim();
}

/**
 * Sanitizes rich HTML for safe rendering where HTML formatting is explicitly needed.
 */
export function sanitizeClientHtml(input: string): string {
  return sanitizeHtml(input, {
    allowedTags: ["b", "i", "em", "strong", "p", "br", "ul", "ol", "li"],
    allowedAttributes: {},
    disallowedTagsMode: "discard",
  }).trim();
}
