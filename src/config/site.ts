/**
 * Site configuration.
 * contactEmail: destination for the contact form (opens the visitor's email client).
 *   Confirmed by ISEC CHAD.
 * url: the public production address (VITE_SITE_URL, e.g. https://www.example.org, no
 *   trailing slash). Used for canonical links, hreflang, Open Graph and the sitemap.
 *   When it is not set, the browser's own origin is used and no sitemap is generated.
 */
const rawUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim().replace(/\/+$/, "");
export const SITE = {
  contactEmail: "contact@agac-intelligence.org",
  url: rawUrl && /^https:\/\/[^/\s]+$/.test(rawUrl) ? rawUrl : undefined,
};
