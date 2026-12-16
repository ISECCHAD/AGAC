import { BASE } from "@/lib/base";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { btn } from "@/components/ui";
import type { Locale } from "@/i18n/locale";

/** After a new deploy, an open tab can ask for a page chunk that no longer exists. */
export function isChunkLoadError(e: unknown): boolean {
  const m = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Unable to preload CSS/i.test(m);
}

const RELOAD_KEY = "agac.chunk-reload";

/** Reload once to pick up the new deploy; never loop if the reload did not help. */
function reloadOnceForNewDeploy(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < 30_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch { return false; }
  window.location.reload();
  return true;
}

type Props = { lang: Locale; resetKey?: string; children: ReactNode };
type State = { error: unknown; chunk: boolean };

/**
 * Catches rendering errors in a page so the header, footer and navigation keep working.
 * No error detail is shown to visitors; the error goes to the console only.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, chunk: false };

  static getDerivedStateFromError(error: unknown): State {
    return { error, chunk: isChunkLoadError(error) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error("Page error", error, info.componentStack);
    if (isChunkLoadError(error)) reloadOnceForNewDeploy();
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null, chunk: false });
  }

  render() {
    if (!this.state.error) return this.props.children;
    const fr = this.props.lang === "fr";
    const ar = this.props.lang === "ar";
    return (
      <div role="alert" className="container max-w-lg space-y-4 py-24">
        <h1 className="text-h1">{ar ? "تعذّر عرض هذه الصفحة" : fr ? "Cette page n'a pas pu s'afficher" : "This page could not be displayed"}</h1>
        <p className="text-ink-secondary">
          {this.state.chunk
            ? ar ? "ربما صدرت نسخة جديدة من البنية التحتية. أعد تحميل الصفحة للحصول عليها." : fr ? "Une nouvelle version de l'infrastructure a peut-être été publiée. Rechargez la page pour l'obtenir." : "A new version of the infrastructure may have been released. Reload the page to get it."
            : ar ? "حدث خطأ غير متوقع. أعد تحميل الصفحة أو عد إلى الصفحة الرئيسية." : fr ? "Une erreur inattendue s'est produite. Rechargez la page ou revenez à l'accueil." : "An unexpected error occurred. Reload the page or go back to the home page."}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={btn("primary", "md")} onClick={() => window.location.reload()}>
            {ar ? "إعادة تحميل الصفحة" : fr ? "Recharger la page" : "Reload the page"}
          </button>
          <a className={btn("secondary", "md")} href={`${BASE}/${this.props.lang}`}>{ar ? "العودة إلى الرئيسية" : fr ? "Retour à l'accueil" : "Back to home"}</a>
        </div>
      </div>
    );
  }
}
