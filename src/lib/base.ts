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

/**
 * srcset for a photo in public/photos: 800 px, 1200 px when the original is larger than
 * that (mobile screens at 2x to 3x pick it instead of the full file), and the large file.
 */
export const photoSrcSet = (file: string, large: number) =>
  [...new Set([800, ...(large > 1200 ? [1200] : []), large])].filter((w) => w <= large).map((w) => `${asset(`${file}-${w}.webp`)} ${w}w`).join(", ");
