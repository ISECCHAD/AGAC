import { Suspense, useEffect } from "react";
import { PageLoading } from "@/pages/PageLoading";
import { Navigate, Outlet, useLocation, useParams } from "react-router-dom";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/locale";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export function Layout() {
  const { lang } = useParams();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  if (!isLocale(lang)) return <Navigate to={`/${DEFAULT_LOCALE}`} replace />;
  return (
    <LocaleProvider lang={lang}>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <ErrorBoundary lang={lang} resetKey={pathname}>
          <Suspense fallback={<PageLoading />}><Outlet /></Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
    </LocaleProvider>
  );
}

/** Root redirect: French by default; honours a language the visitor explicitly chose earlier. */
export function RootRedirect() {
  let saved: string | null = null;
  try { saved = localStorage.getItem("agac.lang"); } catch { /* storage unavailable */ }
  const pref = isLocale(saved ?? undefined) ? saved : DEFAULT_LOCALE;
  return <Navigate to={`/${pref}`} replace />;
}
