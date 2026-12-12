/**
 * Site configuration. CONFIRM these values with AGAC before launch.
 * contactEmail: destination for the contact form (opens the visitor's email client).
 * url: the public production address (VITE_SITE_URL, e.g. https://www.example.org, no
 *   trailing slash). Used for canonical links, hreflang, Open Graph and the sitemap.
 *   When it is not set, the browser's own origin is used and no sitemap is generated.
 */
const rawUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim().replace(/\/+$/, "");
export const SITE = {
  contactEmail: "info@isec-chad.org",
  url: rawUrl && /^https:\/\/[^/\s]+$/.test(rawUrl) ? rawUrl : undefined,
};
