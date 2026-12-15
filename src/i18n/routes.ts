import type { Locale } from "./locale";

/** Localised slugs. Each route key maps to a slug per locale; language switching swaps the slug. */
export const ROUTES = {
  home: { fr: "", en: "" },
  about: { fr: "a-propos", en: "about" },
  intelligence: { fr: "intelligence-climatique", en: "climate-intelligence" },
  formation: { fr: "formation", en: "learning" },
  datalab: { fr: "data-lab", en: "data-lab" },
  connect: { fr: "connect", en: "connect" },
  innovation: { fr: "innovation-opportunites", en: "innovation-opportunities" },
  partners: { fr: "partenaires", en: "partners" },
  archive: { fr: "agac-2025", en: "agac-2025" },
  news: { fr: "actualites", en: "news" },
  contact: { fr: "contact", en: "contact" },
  signin: { fr: "connexion", en: "sign-in" },
  signup: { fr: "inscription", en: "sign-up" },
  explore: { fr: "explorer", en: "explore" },
  design: { fr: "systeme-de-design", en: "design-system" },
  newPassword: { fr: "nouveau-mot-de-passe", en: "new-password" },
  workspace: { fr: "espace", en: "workspace" },
  admin: { fr: "admin/partenaires", en: "admin/partners" },
  adminUsers: { fr: "admin/utilisateurs", en: "admin/users" },
  adminNews: { fr: "admin/actualites", en: "admin/news" },
  adminLibrary: { fr: "admin/bibliotheque", en: "admin/library" },
  adminCourses: { fr: "admin/formations", en: "admin/courses" },
  adminCommunities: { fr: "admin/communautes", en: "admin/communities" },
  adminOpportunities: { fr: "admin/opportunites", en: "admin/opportunities" },
  assistant: { fr: "assistant", en: "assistant" },
  certificates: { fr: "certificats", en: "certificates" },
  privacy: { fr: "confidentialite", en: "privacy" },
} as const satisfies Record<string, { fr: string; en: string }>;
export type RouteKey = keyof typeof ROUTES;

export function pathFor(key: RouteKey, lang: Locale, sub?: string) {
  const slug = ROUTES[key][lang];
  return `/${lang}${slug ? `/${slug}` : ""}${sub ? `/${sub}` : ""}`;
}

/** Translate the current pathname into the other locale, preserving the page (and any sub-path). */
export function switchPath(pathname: string, to: Locale): string {
  const parts = pathname.split("/").filter(Boolean);
  const from = parts[0] as Locale;
  const rest = parts.slice(1).join("/");
  if (!rest) return `/${to}`;
  // longest-slug match first (e.g. "admin/partenaires" before "admin")
  const entries = (Object.keys(ROUTES) as RouteKey[])
    .map((k) => [k, ROUTES[k][from]] as const)
    .filter(([, s]) => s)
    .sort((a, b) => b[1].length - a[1].length);
  for (const [k, slug] of entries) {
    if (rest === slug || rest.startsWith(slug + "/")) {
      const sub = rest.slice(slug.length + 1);
      return pathFor(k, to, sub || undefined);
    }
  }
  return `/${to}`;
}
