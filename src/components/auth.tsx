import type { L } from "@/i18n/locale";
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
  const ar = lang === "ar";
  if (!auth.available) return <>{children}</>; // local prototype mode: page explains itself
  if (auth.loading) return <PageLoading />;
  if (!auth.session) {
    return (
      <Section>
        <EmptyState titleAs="h1" icon={Lock} className="mx-auto max-w-lg" title={ar ? "يلزم تسجيل الدخول" : fr ? "Connexion requise" : "Sign-in required"}
          action={<Link to={`${to("signin")}?next=${encodeURIComponent(pathname)}`} className={btn("primary", "sm")}>{ar ? "تسجيل الدخول" : fr ? "Se connecter" : "Sign in"}</Link>}>
          {ar ? "هذه الصفحة مخصّصة للأعضاء المسجّلين." : fr ? "Cette page est réservée aux membres connectés." : "This page is for signed-in members."}
        </EmptyState>
      </Section>
    );
  }
  const allowed = !need || (need === "admin" ? auth.isAdmin : auth.isStaff);
  if (!allowed) {
    return (
      <Section>
        <EmptyState titleAs="h1" icon={ShieldOff} className="mx-auto max-w-lg" title={ar ? "الوصول مرفوض" : fr ? "Accès refusé" : "Access denied"}
          action={<Link to={to("workspace")} className={btn("secondary", "sm")}>{ar ? "مساحتي" : fr ? "Mon espace" : "My workspace"}</Link>}>
          {need === "admin"
            ? (ar ? "هذه الصفحة مخصّصة للمسؤولين." : fr ? "Cette page est réservée aux administrateurs." : "This page is restricted to administrators.")
            : (ar ? "هذه الصفحة مخصّصة لفريق التحرير (المحرّرون والمسؤولون)." : fr ? "Cette page est réservée à l'équipe éditoriale (éditeurs et administrateurs)." : "This page is restricted to the editorial team (editors and administrators).")}
        </EmptyState>
      </Section>
    );
  }
  return <>{children}</>;
}

export const ROLE_LABEL: Record<string, L> = {
  learner: { fr: "Apprenant·e", en: "Learner", ar: "متعلّم" }, leader: { fr: "Jeune leader", en: "Young leader", ar: "قائد شاب" },
  researcher: { fr: "Chercheur·e", en: "Researcher", ar: "باحث" }, expert: { fr: "Expert·e", en: "Expert", ar: "خبير" },
  trainer: { fr: "Formateur·rice", en: "Trainer", ar: "مدرّب" }, partner: { fr: "Partenaire", en: "Partner", ar: "شريك" },
  editor: { fr: "Éditeur·rice", en: "Editor", ar: "محرّر" }, admin: { fr: "Administrateur·rice", en: "Administrator", ar: "مسؤول" },
};
