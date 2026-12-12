import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Lock, ShieldOff } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { useAuth } from "@/lib/auth";
import { EmptyState, Section, btn } from "@/components/ui";
import { PageLoading } from "@/pages/PageLoading";

/**
 * Client-side gate for UX only. Real enforcement is server-side (RLS): a user who
 * bypasses this gate still receives no privileged data and cannot write.
 */
export function RequireAuth({ need, children }: { need?: "staff" | "admin"; children: ReactNode }) {
  const { lang, to } = useLocale();
  const auth = useAuth();
  const { pathname } = useLocation();
  const fr = lang === "fr";
  if (!auth.available) return <>{children}</>; // local prototype mode: page explains itself
  if (auth.loading) return <PageLoading />;
  if (!auth.session) {
    return (
      <Section>
        <EmptyState titleAs="h1" icon={Lock} className="mx-auto max-w-lg" title={fr ? "Connexion requise" : "Sign-in required"}
          action={<Link to={`${to("signin")}?next=${encodeURIComponent(pathname)}`} className={btn("primary", "sm")}>{fr ? "Se connecter" : "Sign in"}</Link>}>
          {fr ? "Cette page est réservée aux membres connectés." : "This page is for signed-in members."}
        </EmptyState>
      </Section>
    );
  }
  const allowed = !need || (need === "admin" ? auth.isAdmin : auth.isStaff);
  if (!allowed) {
    return (
      <Section>
        <EmptyState titleAs="h1" icon={ShieldOff} className="mx-auto max-w-lg" title={fr ? "Accès refusé" : "Access denied"}
          action={<Link to={to("workspace")} className={btn("secondary", "sm")}>{fr ? "Mon espace" : "My workspace"}</Link>}>
          {need === "admin"
            ? (fr ? "Cette page est réservée aux administrateurs." : "This page is restricted to administrators.")
            : (fr ? "Cette page est réservée à l'équipe éditoriale (éditeurs et administrateurs)." : "This page is restricted to the editorial team (editors and administrators).")}
        </EmptyState>
      </Section>
    );
  }
  return <>{children}</>;
}

export const ROLE_LABEL: Record<string, { fr: string; en: string }> = {
  learner: { fr: "Apprenant·e", en: "Learner" }, leader: { fr: "Jeune leader", en: "Young leader" },
  researcher: { fr: "Chercheur·e", en: "Researcher" }, expert: { fr: "Expert·e", en: "Expert" },
  trainer: { fr: "Formateur·rice", en: "Trainer" }, partner: { fr: "Partenaire", en: "Partner" },
  editor: { fr: "Éditeur·rice", en: "Editor" }, admin: { fr: "Administrateur·rice", en: "Administrator" },
};
