import { Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { useLocale } from "@/i18n/LocaleContext";
import { UI } from "@/content/ui";
import { EmptyState, Section, StatusPill, btn } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";

/** Accounts depend on Supabase Auth (Phase 3). The page states that plainly rather than showing a dead form. */
export default function Account({ mode }: { mode: "signin" | "signup" }) {
  const { t, to, lang } = useLocale();
  const title = t(mode === "signin" ? UI.signIn : UI.signUp);
  return (
    <>
      <Seo title={title} />
      <Section>
        <div className="mx-auto max-w-lg space-y-6">
          <div className="space-y-3"><StatusPill status="unavailable" /><h1 className="text-h1">{title}</h1></div>
          <EmptyState icon={Lock} title={lang === "fr" ? "Les comptes ouvriront en Phase 3" : "Accounts open in Phase 3"}
            action={<div className="flex flex-wrap gap-2"><Link to={to("explore")} className={btn("primary", "sm")}>{t(UI.explore)}</Link><Link to={to("contact")} className={btn("secondary", "sm")}>{lang === "fr" ? "Être informé·e" : "Get notified"}</Link></div>}>
            {lang === "fr"
              ? "La connexion, les profils et les rôles reposeront sur une authentification sécurisée côté serveur (Supabase Auth et Row Level Security). Tant qu'elle n'est pas en place, aucun formulaire de connexion n'est proposé : toutes les pages publiques restent accessibles sans compte."
              : "Sign-in, profiles and roles will rely on secure server-side authentication (Supabase Auth and Row Level Security). Until it is in place, no sign-in form is offered: all public pages remain accessible without an account."}
          </EmptyState>
        </div>
      </Section>
    </>
  );
}
