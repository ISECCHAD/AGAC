import type { Locale } from "./locale";

/** Localised slugs. Each route key maps to a slug per locale; language switching swaps the slug. */
export const ROUTES = {
  home: { fr: "", en: "", ar: "" },
  about: { fr: "a-propos", en: "about", ar: "about" },
  intelligence: { fr: "intelligence-climatique", en: "climate-intelligence", ar: "climate-intelligence" },
  formation: { fr: "formation", en: "learning", ar: "learning" },
  datalab: { fr: "data-lab", en: "data-lab", ar: "data-lab" },
  connect: { fr: "connect", en: "connect", ar: "connect" },
  innovation: { fr: "innovations-opportunites-marketplace", en: "innovations-opportunities-marketplace", ar: "innovations-opportunities-marketplace" },
  partners: { fr: "partenaires", en: "partners", ar: "partners" },
  archive: { fr: "agac-2025", en: "agac-2025", ar: "agac-2025" },
  news: { fr: "actualites", en: "news", ar: "news" },
  contact: { fr: "contact", en: "contact", ar: "contact" },
  signin: { fr: "connexion", en: "sign-in", ar: "sign-in" },
  signup: { fr: "inscription", en: "sign-up", ar: "sign-up" },
  explore: { fr: "explorer", en: "explore", ar: "explore" },
  design: { fr: "systeme-de-design", en: "design-system", ar: "design-system" },
  newPassword: { fr: "nouveau-mot-de-passe", en: "new-password", ar: "new-password" },
  workspace: { fr: "espace", en: "workspace", ar: "workspace" },
  admin: { fr: "admin/partenaires", en: "admin/partners", ar: "admin/partners" },
  adminUsers: { fr: "admin/utilisateurs", en: "admin/users", ar: "admin/users" },
  adminNews: { fr: "admin/actualites", en: "admin/news", ar: "admin/news" },
  adminLibrary: { fr: "admin/bibliotheque", en: "admin/library", ar: "admin/library" },
  adminCourses: { fr: "admin/formations", en: "admin/courses", ar: "admin/courses" },
  adminCommunities: { fr: "admin/communautes", en: "admin/communities", ar: "admin/communities" },
  adminOpportunities: { fr: "admin/opportunites", en: "admin/opportunities", ar: "admin/opportunities" },
  adminProjects: { fr: "admin/projets", en: "admin/projects", ar: "admin/projects" },
  adminResults: { fr: "admin/resultats", en: "admin/results", ar: "admin/results" },
  adminAlumni: { fr: "admin/anciens", en: "admin/alumni", ar: "admin/alumni" },
  assistant: { fr: "assistant", en: "assistant", ar: "assistant" },
  certificates: { fr: "certificats", en: "certificates", ar: "certificates" },
  privacy: { fr: "confidentialite", en: "privacy", ar: "privacy" },
} as const satisfies Record<string, Record<Locale, string>>;
export type RouteKey = keyof typeof ROUTES;

/** Former slugs that now redirect to a route key (old links and bookmarks keep working). */
export const LEGACY_SLUGS: { slug: string; key: RouteKey }[] = [
  { slug: "innovation-opportunites", key: "innovation" },
  { slug: "innovation-opportunities", key: "innovation" },
  { slug: "fonds-climat-marketplace", key: "innovation" },
  { slug: "climate-fund-marketplace", key: "innovation" },
];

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
