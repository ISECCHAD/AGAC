import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useLocale } from "@/i18n/LocaleContext";
import { LOCALES } from "@/i18n/locale";
import { switchPath } from "@/i18n/routes";

/** Per-page title/description, <html lang>, canonical and hreflang alternates. */
export function Seo({ title, description }: { title: string; description?: string }) {
  const { lang } = useLocale();
  const { pathname } = useLocation();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = title ? `${title} — AGAC Intelligence` : "AGAC Intelligence";
    if (description) setMeta("description", description);
    const origin = window.location.origin;
    setLink("canonical", origin + pathname);
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((n) => n.remove());
    for (const l of LOCALES) addAlt(l, origin + switchPath(pathname, l));
    addAlt("x-default", origin + switchPath(pathname, "fr"));
  }, [lang, title, description, pathname]);
  return null;
}
function setMeta(name: string, content: string) {
  let m = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!m) { m = document.createElement("meta"); m.name = name; document.head.appendChild(m); }
  m.content = content;
}
function setLink(rel: string, href: string) {
  let l = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!l) { l = document.createElement("link"); l.rel = rel; document.head.appendChild(l); }
  l.href = href;
}
function addAlt(hreflang: string, href: string) {
  const l = document.createElement("link"); l.rel = "alternate"; l.hreflang = hreflang; l.href = href; document.head.appendChild(l);
}
