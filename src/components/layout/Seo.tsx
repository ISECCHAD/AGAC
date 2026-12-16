import { PREVIEW } from "@/lib/base";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useLocale } from "@/i18n/LocaleContext";
import { LOCALES, dirOf } from "@/i18n/locale";
import { switchPath } from "@/i18n/routes";
import { SITE } from "@/config/site";

const OG_LOCALE = { fr: "fr_FR", en: "en_GB", ar: "ar_AR" } as const;

/**
 * Per-page title/description, <html lang>, canonical, hreflang alternates and Open Graph.
 * `noindex` keeps private or utility pages (sign-in, workspace, admin, 404) out of search
 * engines; a "404" title implies it. Elements it manages carry data-seo so the build-time
 * prerender (scripts/prerender.mjs) can copy exactly this set into static HTML.
 */
export function Seo({ title, description, noindex }: { title: string; description?: string; noindex?: boolean }) {
  const { lang } = useLocale();
  const { pathname } = useLocation();
  const hide = noindex || title === "404" || PREVIEW;
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dirOf(lang);
    const full = title ? `${title} · AGAC Intelligence` : "AGAC Intelligence";
    document.title = full;
    document.querySelectorAll("[data-seo]").forEach((n) => n.remove());
    const origin = SITE.url ?? window.location.origin;
    const desc = description ?? document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content;
    if (description) setMeta("name", "description", description);
    if (hide) { add("meta", { name: "robots", content: "noindex" }); return; }
    add("link", { rel: "canonical", href: origin + pathname });
    for (const l of LOCALES) add("link", { rel: "alternate", hreflang: l, href: origin + switchPath(pathname, l) });
    add("link", { rel: "alternate", hreflang: "x-default", href: origin + switchPath(pathname, "fr") });
    add("meta", { property: "og:type", content: "website" });
    add("meta", { property: "og:site_name", content: "AGAC Intelligence" });
    add("meta", { property: "og:title", content: full });
    if (desc) add("meta", { property: "og:description", content: desc });
    add("meta", { property: "og:url", content: origin + pathname });
    add("meta", { property: "og:locale", content: OG_LOCALE[lang] });
    add("meta", { name: "twitter:card", content: "summary" });
  }, [lang, title, description, pathname, hide]);
  return null;
}

function setMeta(attr: "name", key: string, content: string) {
  let m = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!m) { m = document.createElement("meta"); m.setAttribute(attr, key); document.head.appendChild(m); }
  m.content = content;
}
function add(tag: "meta" | "link", attrs: Record<string, string>) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.setAttribute("data-seo", "");
  document.head.appendChild(el);
}
