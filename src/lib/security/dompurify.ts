/**
 * Strips HTML tags and control characters from plain-text form fields. Small on
 * purpose: it is part of every page's download. The API routes run the full
 * sanitize-html library (see sanitize.ts) before anything is saved.
 */
export function sanitizeClientText(input: string): string {
  let text = input.replace(
    /<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
    ""
  );
  let previous: string;
  do {
    previous = text;
    // Only real tags, so "size < 5 and > 2" stays as typed
    text = text.replace(/<\/?[a-z!][^>]*>/gi, "");
  } while (text !== previous);
  return text.replace(/[\u0000-\u001F\u007F]/g, "").trim();
}
