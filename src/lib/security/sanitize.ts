import sanitizeHtml from "sanitize-html";

/**
 * Strips all HTML tags and attributes for plain-text fields (names, addresses,
 * order notes, search queries, contact messages) before database insertion.
 */
export function sanitizePlainText(input: string, maxLength = 2000): string {
  const cleaned = sanitizeHtml(input, {
    allowedTags: [],
    allowedAttributes: {},
    disallowedTagsMode: "discard",
  });
  return cleaned.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLength);
}

/**
 * Sanitizes rich-text HTML using a strict allowlist (for any future rich-text
 * descriptions or reviews), stripping scripts, event handlers, and unsafe tags.
 */
export function sanitizeRichHtml(input: string, maxLength = 5000): string {
  const cleaned = sanitizeHtml(input, {
    allowedTags: ["b", "i", "em", "strong", "p", "br", "ul", "ol", "li"],
    allowedAttributes: {},
    disallowedTagsMode: "discard",
  });
  return cleaned.trim().slice(0, maxLength);
}
