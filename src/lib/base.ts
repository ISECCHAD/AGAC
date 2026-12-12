/**
 * Where the site is served from. "" in production (served at the domain root);
 * "/AGAC" for the GitHub Pages preview (built with --base=/AGAC/).
 */
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** A file from public/ (e.g. "/brand/logo.webp"), prefixed with the base. Absolute URLs pass through. */
export const asset = (p: string) => (p.startsWith("/") ? BASE + p : p);

/**
 * Public preview build (VITE_PREVIEW=1): not the official site. It shows a banner, asks search
 * engines not to index it, and shows partner names instead of logos whose use is not yet authorised.
 */
export const PREVIEW = import.meta.env.VITE_PREVIEW === "1";
