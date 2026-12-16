import type { Locale } from "@/i18n/locale";
import { BASE } from "@/lib/base";
import { safeInternalPath } from "@/lib/safePath";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Lock, MailCheck } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { UI } from "@/content/ui";
import { useAuth } from "@/lib/auth";
import { Button, EmptyState, Notice, Section, StatusPill, btn } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { PageLoading } from "./PageLoading";
import { cn } from "@/lib/cn";

type Mode = "signin" | "signup" | "newPassword";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Map common Supabase Auth errors to clear bilingual messages. */
function explain(error: string, lang: Locale) {
  const fr = lang === "fr", ar = lang === "ar";
  const e = error.toLowerCase();
  if (e.includes("invalid login")) return ar ? "البريد الإلكتروني أو كلمة المرور غير صحيحة." : fr ? "Adresse e-mail ou mot de passe incorrect." : "Incorrect email address or password.";
  if (e.includes("email not confirmed")) return ar ? "يُرجى أولًا تأكيد بريدك الإلكتروني عبر الرابط الذي وصلك." : fr ? "Confirmez d'abord votre adresse e-mail via le lien reçu." : "Please confirm your email address using the link you received first.";
  if (e.includes("already registered")) return ar ? "يوجد حساب بهذا العنوان. يُرجى تسجيل الدخول." : fr ? "Un compte existe déjà avec cette adresse. Connectez-vous." : "An account already exists for this address. Please sign in.";
  if (e.includes("rate limit") || e.includes("too many")) return ar ? "محاولات كثيرة. أعد المحاولة بعد بضع دقائق." : fr ? "Trop de tentatives. Réessayez dans quelques minutes." : "Too many attempts. Please try again in a few minutes.";
  if (e.includes("password")) return ar ? "كلمة المرور مرفوضة: استخدم 10 أحرف على الأقل." : fr ? "Mot de passe refusé : utilisez au moins 10 caractères." : "Password rejected: use at least 10 characters.";
  if (e.includes("fetch") || e.includes("network")) return ar ? "تعذّر الاتصال بالخادم. تحقّق من اتصالك." : fr ? "Connexion au serveur impossible. Vérifiez votre réseau." : "Could not reach the server. Check your connection.";
  return error;
}

export default function Account({ mode }: { mode: Mode }) {
  const { t, to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const [params] = useSearchParams();
  const next = params.get("next");
  const safeNext = safeInternalPath(next) ?? to("workspace");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<null | "confirm" | "magic" | "reset">(null);
  const [usePassword, setUsePassword] = useState(true);
  const title = mode === "signin" ? t(UI.signIn) : mode === "signup" ? t(UI.signUp) : ar ? "كلمة مرور جديدة" : fr ? "Nouveau mot de passe" : "New password";

  if (!auth.available) {
    return (
      <>
        <Seo title={title} noindex />
        <Section>
          <div className="mx-auto max-w-lg space-y-6">
            <div className="space-y-3"><StatusPill status="unavailable" /><h1 className="text-h1">{title}</h1></div>
            <EmptyState icon={Lock} title={ar ? "الحسابات غير متاحة بعد" : fr ? "Les comptes ne sont pas encore ouverts" : "Accounts are not open yet"}
              action={<div className="flex flex-wrap gap-2"><Link to={to("explore")} className={btn("primary", "sm")}>{t(UI.explore)}</Link><Link to={to("contact")} className={btn("secondary", "sm")}>{ar ? "أعلمني" : fr ? "Être informé·e" : "Get notified"}</Link></div>}>
              {ar ? "سيُفعَّل تسجيل الدخول الآمن حين يعمل خادم المصادقة في البنية التحتية. تبقى جميع الصفحات العامة متاحة دون حساب." : fr
                ? "La connexion sécurisée sera activée lorsque le serveur d'authentification de l'infrastructure sera en service. Toutes les pages publiques restent accessibles sans compte."
                : "Secure sign-in will be enabled once the infrastructure's authentication server is live. All public pages remain accessible without an account."}
            </EmptyState>
          </div>
        </Section>
      </>
    );
  }
  if (auth.loading) return <PageLoading />;
  if (auth.session && mode !== "newPassword") return <Navigate to={safeNext} replace />;

  const origin = window.location.origin + BASE;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const err: Record<string, string> = {};
    if (mode !== "newPassword" && !EMAIL_RE.test(v("email"))) err.email = ar ? "أدخل بريدًا إلكترونيًا صالحًا." : fr ? "Indiquez une adresse e-mail valide." : "Enter a valid email address.";
    if (mode === "signup" && v("name").length < 2) err.name = ar ? "أدخل اسمك." : fr ? "Indiquez votre nom." : "Enter your name.";
    if ((mode !== "signin" || usePassword) && String(f.get("password") ?? "").length < (mode === "signin" ? 1 : 10))
      err.password = mode === "signin" ? (ar ? "أدخل كلمة المرور." : fr ? "Indiquez votre mot de passe." : "Enter your password.") : (ar ? "10 أحرف على الأقل." : fr ? "Au moins 10 caractères." : "At least 10 characters.");
    if (mode === "signup" && !f.get("terms")) err.terms = ar ? "موافقتك مطلوبة لإنشاء حساب." : fr ? "Votre accord est nécessaire pour créer un compte." : "Your consent is required to create an account.";
    setErrors(err); setFormError(null);
    if (Object.keys(err).length) { (e.currentTarget.querySelector(`[name="${Object.keys(err)[0]}"]`) as HTMLElement | null)?.focus(); return; }
    setBusy(true);
    const pw = String(f.get("password") ?? "");
    try {
      if (mode === "signin") {
        const r = usePassword ? await auth.signIn(v("email"), pw) : await auth.sendMagicLink(v("email"), origin + safeNext);
        if (r.error) setFormError(explain(r.error, lang)); else if (!usePassword) setSent("magic");
      } else if (mode === "signup") {
        const r = await auth.signUp(v("email"), pw, v("name"), lang, origin + to("workspace"));
        if (r.error) setFormError(explain(r.error, lang)); else if (r.needsConfirmation) setSent("confirm");
      } else {
        const { getSupabase } = await import("@/lib/supabase");
        const sb = await getSupabase();
        const { error } = await sb.auth.updateUser({ password: pw });
        if (error) setFormError(explain(error.message, lang)); else window.location.assign(BASE + to("workspace"));
      }
    } finally { setBusy(false); }
  }
  async function forgot(email: string) {
    if (!EMAIL_RE.test(email)) { setErrors({ email: ar ? "أدخل بريدك الإلكتروني أولًا." : fr ? "Indiquez d'abord votre adresse e-mail." : "Enter your email address first." }); return; }
    setBusy(true);
    const r = await auth.resetPassword(email, origin + to("newPassword"));
    setBusy(false);
    if (r.error) setFormError(explain(r.error, lang)); else setSent("reset");
  }

  if (sent) {
    const body = {
      confirm: ar ? "أرسلنا إليك رابط تأكيد. افتحه لتفعيل حسابك." : fr ? "Nous vous avons envoyé un lien de confirmation. Ouvrez-le pour activer votre compte." : "We sent you a confirmation link. Open it to activate your account.",
      magic: ar ? "إن كان هناك حساب بهذا العنوان، فقد أُرسل إليه رابط تسجيل الدخول للتو." : fr ? "Si un compte existe pour cette adresse, un lien de connexion vient d'être envoyé." : "If an account exists for this address, a sign-in link has just been sent.",
      reset: ar ? "إن كان هناك حساب بهذا العنوان، فقد أُرسل إليه رابط إعادة التعيين للتو." : fr ? "Si un compte existe pour cette adresse, un lien de réinitialisation vient d'être envoyé." : "If an account exists for this address, a reset link has just been sent.",
    }[sent];
    return (
      <Section><div role="status" className="mx-auto max-w-lg"><EmptyState titleAs="h1" icon={MailCheck} title={ar ? "تفقّد بريدك الوارد" : fr ? "Vérifiez votre messagerie" : "Check your inbox"}>{body}</EmptyState></div></Section>
    );
  }

  const field = (k: string) => cn("mt-1.5 block w-full rounded-md border bg-surface-elevated px-3 py-2.5 text-body", errors[k] ? "border-status-error" : "border-line-strong");
  const Err = ({ k }: { k: string }) => errors[k] ? <p id={`${k}-err`} className="mt-1 text-caption font-medium text-status-error">{errors[k]}</p> : null;
  const aria = (k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-err` : undefined });

  return (
    <>
      <Seo title={title} noindex />
      <Section>
        <div className="mx-auto max-w-md">
          <h1 className="text-h1">{title}</h1>
          <p className="mt-2 text-ink-secondary">
            {mode === "signin" && (ar ? "ادخل إلى مساحة عملك في AGAC Intelligence." : fr ? "Accédez à votre espace AGAC Intelligence." : "Access your AGAC Intelligence workspace.")}
            {mode === "signup" && (ar ? "انضم إلى مجتمع AGAC. يبقى ملفك خاصًا حتى تختار إظهاره." : fr ? "Rejoignez la communauté AGAC. Votre profil reste privé tant que vous ne choisissez pas de le rendre visible." : "Join the AGAC community. Your profile stays private until you choose to make it visible.")}
            {mode === "newPassword" && (ar ? "اختر كلمة مرور جديدة." : fr ? "Choisissez un nouveau mot de passe." : "Choose a new password.")}
          </p>
          <form noValidate onSubmit={submit} className="mt-8 space-y-5">
            {formError && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{formError}</div>}
            {mode === "signup" && (
              <label className="block text-small font-medium">{ar ? "الاسم المعروض" : fr ? "Nom affiché" : "Display name"}<input name="name" autoComplete="name" className={field("name")} {...aria("name")} /><Err k="name" /></label>
            )}
            {mode !== "newPassword" && (
              <label className="block text-small font-medium">{ar ? "البريد الإلكتروني" : fr ? "Adresse e-mail" : "Email address"}<input name="email" type="email" autoComplete="email" className={field("email")} {...aria("email")} /><Err k="email" /></label>
            )}
            {(mode !== "signin" || usePassword) && (
              <label className="block text-small font-medium">{ar ? "كلمة المرور" : fr ? "Mot de passe" : "Password"}
                <input name="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} className={field("password")} {...aria("password")} />
                {mode !== "signin" && !errors.password && <span className="mt-1 block text-caption text-ink-secondary">{ar ? "10 أحرف على الأقل." : fr ? "Au moins 10 caractères." : "At least 10 characters."}</span>}
                <Err k="password" />
              </label>
            )}
            {mode === "signup" && (
              <div>
                <label className="flex items-start gap-3 text-small"><input name="terms" type="checkbox" className="mt-1 size-4 accent-canopy" {...aria("terms")} />
                  <span>{ar ? "أوافق على أن تحفظ AGAC بيانات حسابي لتقديم الخدمة. يمكنني حذف حسابي في أي وقت." : fr ? "J'accepte que l'AGAC conserve mes données de compte pour fournir le service. Je peux supprimer mon compte à tout moment." : "I agree that AGAC stores my account data to provide the service. I can delete my account at any time."}</span></label>
                <p className="mt-1 ps-7 text-caption"><Link className="link" to={to("privacy")}>{ar ? "ما تحفظه البنية التحتية (الخصوصية)" : fr ? "Ce que l'infrastructure enregistre (confidentialité)" : "What the infrastructure stores (privacy)"}</Link></p>
                <Err k="terms" />
              </div>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
              {busy ? (ar ? "يُرجى الانتظار…" : fr ? "Veuillez patienter…" : "Please wait…")
                : mode === "signin" ? (usePassword ? t(UI.signIn) : (ar ? "أرسل لي رابط تسجيل الدخول بالبريد" : fr ? "Recevoir un lien de connexion" : "Email me a sign-in link"))
                : mode === "signup" ? t(UI.signUp) : (ar ? "حفظ" : fr ? "Enregistrer" : "Save")}
            </Button>
            {mode === "signin" && (
              <div className="flex flex-wrap justify-between gap-2 text-small">
                <button type="button" className="link" onClick={() => { setUsePassword(!usePassword); setErrors({}); }}>
                  {usePassword ? (ar ? "استخدم رابطًا بالبريد بدلًا من ذلك" : fr ? "Recevoir un lien par e-mail" : "Use an email link instead") : (ar ? "استخدم كلمة مرور بدلًا من ذلك" : fr ? "Utiliser un mot de passe" : "Use a password instead")}
                </button>
                <button type="button" className="link" onClick={(ev) => forgot(String(new FormData(ev.currentTarget.form!).get("email") ?? "").trim())}>{ar ? "نسيت كلمة المرور؟" : fr ? "Mot de passe oublié ?" : "Forgot password?"}</button>
              </div>
            )}
          </form>
          {mode !== "newPassword" && (
            <p className="mt-8 border-t hairline pt-6 text-small text-ink-secondary">
              {mode === "signin" ? (ar ? "ليس لديك حساب؟ " : fr ? "Pas encore de compte ? " : "No account yet? ") : (ar ? "لديك حساب؟ " : fr ? "Déjà membre ? " : "Already a member? ")}
              <Link to={mode === "signin" ? to("signup") : to("signin")} className="link font-medium">{mode === "signin" ? t(UI.signUp) : t(UI.signIn)}</Link>
            </p>
          )}
          {mode === "signup" && <Notice tone="integrity" className="mt-6">{ar ? "لا يمنح الأدوار التحريرية (محرّر، مسؤول) إلا مسؤول." : fr ? "Les rôles éditoriaux (éditeur, administrateur) sont attribués uniquement par un administrateur." : "Editorial roles (editor, administrator) are granted only by an administrator."}</Notice>}
        </div>
      </Section>
    </>
  );
}
