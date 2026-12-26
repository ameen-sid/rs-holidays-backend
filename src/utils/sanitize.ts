/**
 * Lightweight HTML & text sanitizer to prevent stored/reflected XSS
 * without requiring heavy DOM dependencies.
 */

export function sanitizeHtml(input: string): string {
  if (!input || typeof input !== "string") return "";

  return (
    input
      // Remove script, style, iframe, object, embed, form tags and their contents
      .replace(/<(script|style|iframe|object|embed|applet|meta|link|base)[^>]*>[\s\S]*?<\/\1>/gi, "")
      .replace(/<(script|style|iframe|object|embed|applet|meta|link|base)[^>]*\/?>/gi, "")
      // Remove inline event handlers (onclick=, onerror=, onload=, etc.)
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      // Neutralize javascript:, vbscript:, and data:text/html URLs in href/src/action
      .replace(
        /\b(href|src|action|xlink:href)\s*=\s*(['"]?)\s*(?:javascript|vbscript|data:text\/html)[^'">\s]*/gi,
        '$1=$2#'
      )
  );
}

export function stripHtml(input: string): string {
  if (!input || typeof input !== "string") return "";
  return input.replace(/<[^>]*>/g, "").trim();
}
