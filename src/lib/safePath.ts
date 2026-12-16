/**
 * Returns `raw` only if it is a same-site path under /fr, /en or /ar, else null.
 * Rejects absolute and protocol-relative URLs, backslashes (browsers read "\" as "/",
 * so "/\evil.example" would leave the site), control characters and whitespace.
 */
export function safeInternalPath(raw: string | null | undefined): string | null {
  if (!raw || raw.length > 512) return null;
  if (/[\\\s\u0000-\u001F\u007F]/.test(raw)) return null;
  if (!/^\/(fr|en|ar)(\/|$|\?|#)/.test(raw)) return null;
  try {
    const u = new URL(raw, "https://agac.invalid");
    if (u.origin !== "https://agac.invalid" || !/^\/(fr|en|ar)(\/|$)/.test(u.pathname)) return null;
    return u.pathname + u.search + u.hash;
  } catch { return null; }
}
