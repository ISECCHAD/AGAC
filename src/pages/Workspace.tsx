import { field } from "@/i18n/field";
import { intlLocale } from "@/i18n/locale";
import { BASE } from "@/lib/base";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Building2, Gauge, GraduationCap, Lightbulb, LogOut, MessagesSquare, Newspaper, Shield, Sparkles, Sprout, Target, UserCheck, Users } from "lucide-react";
import { MyAlumni } from "@/components/AlumniMentoring";
import { innovationApi, type Opportunity } from "@/lib/innovation";
import { DeadlineBadge } from "./Innovation";
import { LANG_NAME, THEMES, labelOf } from "@/content/library";
import { learningApi, pick, type Certificate, type Enrolment } from "@/lib/learning";
import { contentApi } from "@/lib/content";
import { useLocale } from "@/i18n/LocaleContext";
import { useAuth, type Profile } from "@/lib/auth";
import { RequireAuth, ROLE_LABEL } from "@/components/auth";
import { Button, EmptyState, Notice, Section, Tag } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { PILLARS } from "@/content/pillars";
import { StatusPill } from "@/components/ui";

export default function Workspace() {
  return <RequireAuth><WorkspaceInner /></RequireAuth>;
}

function WorkspaceInner() {
  const { t, to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  if (!auth.available) {
    return <Section><Seo title={ar ? "مساحتي" : fr ? "Mon espace" : "My workspace"} noindex /><EmptyState titleAs="h1" className="mx-auto max-w-lg" title={ar ? "مساحة العمل غير متاحة" : fr ? "Espace indisponible" : "Workspace unavailable"}>{ar ? "الحسابات غير متاحة بعد." : fr ? "Les comptes ne sont pas encore ouverts." : "Accounts are not open yet."}</EmptyState></Section>;
  }
  const p = auth.profile;
  const shortcuts = [
    { href: to("intelligence"), icon: Gauge, label: ar ? "فهرس المؤشرات" : fr ? "Catalogue d'indicateurs" : "Indicator catalogue", show: true },
    { href: to("archive"), icon: Building2, label: "AGAC 2025", show: true },
    { href: to("admin"), icon: Shield, label: ar ? "إدارة الشركاء" : fr ? "Gestion des partenaires" : "Partner management", show: auth.isStaff },
    { href: to("adminNews"), icon: Newspaper, label: ar ? "الأخبار (CMS)" : fr ? "Actualités (CMS)" : "News (CMS)", show: auth.isStaff },
    { href: to("adminLibrary"), icon: BookOpen, label: ar ? "المكتبة (CMS)" : fr ? "Bibliothèque (CMS)" : "Library (CMS)", show: auth.isStaff },
    { href: to("adminCourses"), icon: GraduationCap, label: ar ? "الدورات (CMS)" : fr ? "Formations (CMS)" : "Courses (CMS)", show: auth.isStaff },
    { href: to("adminOpportunities"), icon: Lightbulb, label: ar ? "الفرص (CMS)" : fr ? "Opportunités (CMS)" : "Opportunities (CMS)", show: auth.isStaff },
    { href: to("adminProjects"), icon: Sprout, label: ar ? "مختبر الحلول (CMS)" : fr ? "Solutions Lab (CMS)" : "Solutions Lab (CMS)", show: auth.isStaff },
    { href: to("adminResults"), icon: Target, label: ar ? "إطار النتائج (CMS)" : fr ? "Cadre de résultats (CMS)" : "Results framework (CMS)", show: auth.isStaff },
    { href: to("assistant"), icon: Sparkles, label: ar ? "مساعد الوثائق" : fr ? "Assistant documentaire" : "Document assistant", show: true },
    { href: to("adminCommunities"), icon: MessagesSquare, label: ar ? "المجتمعات (CMS)" : fr ? "Communautés (CMS)" : "Communities (CMS)", show: auth.isStaff },
    { href: to("connect"), icon: MessagesSquare, label: "AGAC Connect", show: !auth.isStaff },
    { href: to("adminAlumni"), icon: UserCheck, label: ar ? "الخريجون والإرشاد (إدارة)" : fr ? "Anciens et mentorat (administration)" : "Alumni and mentoring (admin)", show: auth.isAdmin },
    { href: to("adminUsers"), icon: Users, label: ar ? "المستخدمون والأدوار" : fr ? "Utilisateurs et rôles" : "Users and roles", show: auth.isAdmin },
  ].filter((s) => s.show);

  return (
    <>
      <Seo title={ar ? "مساحتي" : fr ? "Mon espace" : "My workspace"} noindex />
      <Section className="!pt-10">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <p className="eyebrow">{ar ? "مساحتي" : fr ? "Mon espace" : "My workspace"}</p>
            <h1 className="text-h1">{ar ? "مرحبًا" : fr ? "Bonjour" : "Hello"}, {p?.display_name ?? auth.email}</h1>
            <div className="flex flex-wrap gap-2">{auth.roles.map((r) => <Tag key={r}>{ROLE_LABEL[r]?.[lang] ?? r}</Tag>)}</div>
          </div>
          <Button variant="secondary" onClick={() => auth.signOut()}><LogOut aria-hidden className="size-4" />{ar ? "تسجيل الخروج" : fr ? "Se déconnecter" : "Sign out"}</Button>
        </div>

        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div className="space-y-8">
            <div>
              <h2 className="mb-4 text-h3">{ar ? "اختصارات" : fr ? "Raccourcis" : "Shortcuts"}</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {shortcuts.map((s) => (
                  <li key={s.href}><Link to={s.href} className="group flex items-center gap-3 rounded-lg border hairline bg-surface-elevated p-4 hover:shadow-lg">
                    <s.icon aria-hidden className="size-5 text-moss-ink" /><span className="flex-1 text-small font-medium">{s.label}</span><ArrowRight aria-hidden className="size-4 text-ink-secondary group-hover:text-canopy" />
                  </Link></li>
                ))}
              </ul>
            </div>
            <MyCourses />
            <MyCertificates />
            <MySaved />
            <MyAlumni />
            <div>
              <h2 className="mb-4 text-h3">{ar ? "وحداتي" : fr ? "Mes modules" : "My modules"}</h2>
              <ul className="divide-y divide-line-subtle rounded-lg border hairline bg-surface-elevated">
                {PILLARS.map((pl) => (
                  <li key={pl.id} className="flex items-center justify-between gap-3 p-4 text-small">
                    <Link to={to(pl.route)} className="font-medium hover:text-canopy">{t(pl.name)}</Link><StatusPill status={pl.status} />
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-caption text-ink-secondary">{ar ? "سيظهر هنا التقدّم والموارد المحفوظة والتوصيات مع افتتاح الوحدات." : fr ? "Progression, ressources enregistrées et recommandations apparaîtront ici à l'ouverture des modules." : "Progress, saved resources and recommendations will appear here as modules open."}</p>
            </div>
          </div>
          <div className="space-y-8">
            {p ? <ProfileForm profile={p} /> : <Notice tone="warning">{ar ? "الملف غير موجود. أعد تحميل الصفحة؛ وإن استمر الأمر، تواصل مع الفريق." : fr ? "Profil introuvable. Rechargez la page ; si le problème persiste, contactez l'équipe." : "Profile not found. Reload the page; if this persists, contact the team."}</Notice>}
            <DeleteAccount />
          </div>
        </div>
      </Section>
    </>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [expertise, setExpertise] = useState<string[]>(profile.expertise ?? []);
  const [languages, setLanguages] = useState<string[]>(profile.languages ?? []);
  const flip = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const chip = (on: boolean) => `rounded-full border px-2.5 py-1 text-caption ${on ? "border-canopy bg-canopy text-ivory" : "border-line-strong/60 bg-surface-elevated"}`;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("display_name") ?? "").trim();
    const country = String(f.get("country_code") ?? "").trim().toUpperCase();
    if (name.length < 1 || name.length > 120) { setError(ar ? "يجب أن يتراوح الاسم بين 1 و120 حرفًا." : fr ? "Le nom doit contenir entre 1 et 120 caractères." : "Name must be between 1 and 120 characters."); setState("error"); return; }
    if (expertise.length > 12) { setError(ar ? "12 مجال خبرة كحد أقصى." : fr ? "12 domaines d'expertise au maximum." : "At most 12 areas of expertise."); setState("error"); return; }
    if (country && !/^[A-Z]{2}$/.test(country)) { setError(ar ? "رمز البلد: حرفان (مثل TD)." : fr ? "Code pays : deux lettres (ex. TD)." : "Country code: two letters (e.g. TD)."); setState("error"); return; }
    setState("saving"); setError(null);
    const r = await auth.updateProfile({
      display_name: name, preferred_locale: f.get("preferred_locale") === "en" ? "en" : "fr", country_code: country || null,
      bio: String(f.get("bio") ?? "").trim() || null, visibility: (f.get("visibility") as Profile["visibility"]) ?? "private",
      headline: String(f.get("headline") ?? "").trim() || null, organisation: String(f.get("organisation") ?? "").trim() || null,
      expertise, languages,
      consent_directory: !!f.get("consent_directory"), consent_messaging: !!f.get("consent_messaging"),
    });
    if (r.error) { setError(r.error); setState("error"); } else setState("saved");
  }
  const input = "mt-1.5 block w-full rounded-md border border-line-strong bg-surface-elevated px-3 py-2.5 text-body";
  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-lg border hairline bg-surface-elevated p-6">
      <h2 className="text-h3">{ar ? "الملف الشخصي والخصوصية" : fr ? "Profil et confidentialité" : "Profile and privacy"}</h2>
      <div role="status" aria-live="polite">
        {state === "saved" && <Notice tone="integrity">{ar ? "حُفظ الملف الشخصي." : fr ? "Profil enregistré." : "Profile saved."}</Notice>}
        {state === "error" && error && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{error}</div>}
      </div>
      <label className="block text-small font-medium">{ar ? "الاسم المعروض" : fr ? "Nom affiché" : "Display name"}<input name="display_name" defaultValue={profile.display_name} maxLength={120} className={input} /></label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-small font-medium">{ar ? "اللغة المفضلة" : fr ? "Langue préférée" : "Preferred language"}
          <select name="preferred_locale" defaultValue={profile.preferred_locale} className={input}><option value="fr">Français</option><option value="en">English</option></select></label>
        <label className="block text-small font-medium">{ar ? "البلد (رمز ISO، اختياري)" : fr ? "Pays (code ISO, facultatif)" : "Country (ISO code, optional)"}<input name="country_code" defaultValue={profile.country_code ?? ""} maxLength={2} placeholder="TD" className={input + " uppercase"} /></label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-small font-medium">{ar ? "العنوان المهني (اختياري)" : fr ? "Titre professionnel (facultatif)" : "Professional headline (optional)"}<input name="headline" defaultValue={profile.headline ?? ""} maxLength={160} placeholder={ar ? "مثال: محامية بيئية" : fr ? "ex. Juriste en droit de l'environnement" : "e.g. Environmental lawyer"} className={input} /></label>
        <label className="block text-small font-medium">{ar ? "المنظمة (اختياري)" : fr ? "Organisation (facultatif)" : "Organisation (optional)"}<input name="organisation" defaultValue={profile.organisation ?? ""} maxLength={160} className={input} /></label>
      </div>
      <fieldset><legend className="mb-2 text-small font-medium">{ar ? "مجالات الخبرة (12 كحد أقصى)" : fr ? "Domaines d'expertise (12 max.)" : "Areas of expertise (max. 12)"}</legend>
        <div className="flex flex-wrap gap-1.5">{Object.keys(THEMES).map((k) => <button key={k} type="button" aria-pressed={expertise.includes(k)} className={chip(expertise.includes(k))} onClick={() => flip(expertise, setExpertise, k)}>{labelOf(THEMES, k, lang)}</button>)}</div></fieldset>
      <fieldset><legend className="mb-2 text-small font-medium">{ar ? "لغات العمل" : fr ? "Langues de travail" : "Working languages"}</legend>
        <div className="flex flex-wrap gap-1.5">{Object.keys(LANG_NAME).map((k) => <button key={k} type="button" aria-pressed={languages.includes(k)} className={chip(languages.includes(k))} onClick={() => flip(languages, setLanguages, k)}>{labelOf(LANG_NAME, k, lang)}</button>)}</div></fieldset>
      <label className="block text-small font-medium">{ar ? "نبذة عنك (اختياري)" : fr ? "Présentation (facultatif)" : "About you (optional)"}<textarea name="bio" rows={3} maxLength={1000} defaultValue={profile.bio ?? ""} className={input} /></label>
      <fieldset className="space-y-3">
        <legend className="text-small font-medium">{ar ? "ظهور الملف الشخصي" : fr ? "Visibilité du profil" : "Profile visibility"}</legend>
        {(["private", "members", "public"] as const).map((v) => (
          <label key={v} className="flex items-start gap-3 text-small">
            <input type="radio" name="visibility" value={v} defaultChecked={profile.visibility === v} className="mt-1 accent-canopy" />
            <span>{{ private: ar ? "خاص، مرئي لك وحدك" : fr ? "Privé, visible par vous seul·e" : "Private, visible only to you", members: ar ? "للأعضاء، مرئي للأعضاء المسجّلين" : fr ? "Membres, visible par les membres connectés" : "Members, visible to signed-in members", public: ar ? "عام، مرئي للجميع بمن فيهم الزوار دون حساب" : fr ? "Public, visible par tous, y compris sans compte" : "Public, visible to everyone, including visitors without an account" }[v]}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="text-small font-medium">{ar ? "الموافقة" : fr ? "Consentements" : "Consent"}</legend>
        <label className="flex items-start gap-3 text-small"><input type="checkbox" name="consent_directory" defaultChecked={profile.consent_directory} className="mt-1 accent-canopy" /><span>{ar ? "الظهور في دليل أعضاء AGAC Connect." : fr ? "Apparaître dans l'annuaire des membres d'AGAC Connect." : "Appear in the AGAC Connect member directory."}</span></label>
        <label className="flex items-start gap-3 text-small"><input type="checkbox" name="consent_messaging" defaultChecked={profile.consent_messaging} className="mt-1 accent-canopy" /><span>{ar ? "تلقّي رسائل من أعضاء آخرين (حين تُفتح المراسلة)." : fr ? "Recevoir des messages d'autres membres (lorsque la messagerie ouvrira)." : "Receive messages from other members (when messaging opens)."}</span></label>
        <p className="text-caption text-ink-secondary">{ar ? "لا يظهر ملفك في الدليل إلا إذا حدّدت الخانة الأولى واخترت «للأعضاء» أو «عام»." : fr ? "Votre profil n'apparaît dans l'annuaire que si vous cochez la première case ET choisissez « Membres » ou « Public »." : "Your profile appears in the directory only if you tick the first box AND choose “Members” or “Public”."}</p>
      </fieldset>
      <Button type="submit" disabled={state === "saving"} aria-busy={state === "saving"}>{state === "saving" ? (ar ? "جارٍ الحفظ…" : fr ? "Enregistrement…" : "Saving…") : (ar ? "حفظ" : fr ? "Enregistrer" : "Save")}</Button>
    </form>
  );
}

const CONFIRM_WORD = { fr: "SUPPRIMER", en: "DELETE", ar: "حذف" } as const;

/** Self-service erasure. The server function removes the auth user (profile and roles cascade) and refuses for the last administrator. */
function DeleteAccount() {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const word = CONFIRM_WORD[lang];
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (typed.trim() !== word) return;
    setBusy(true); setError(null);
    try {
      await contentApi.deleteMyAccount();
      window.location.assign(`${BASE}/${lang}`);
    } catch (err) {
      const m = err instanceof Error ? err.message : String(err);
      setError(/last administrator/i.test(m)
        ? (ar ? "أنت آخر مسؤول. عيّن مسؤولًا آخر أولًا." : fr ? "Vous êtes le·la dernier·ère administrateur·rice. Désignez d'abord un·e autre administrateur·rice." : "You are the last administrator. Appoint another administrator first.")
        : (ar ? "فشل الحذف: " : fr ? "La suppression a échoué : " : "Deletion failed: ") + m);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border border-status-error/40 bg-surface-elevated p-6" aria-labelledby="del-title">
      <h2 id="del-title" className="text-h3 text-status-error">{ar ? "حذف حسابي" : fr ? "Supprimer mon compte" : "Delete my account"}</h2>
      <p className="text-small text-ink-secondary">{ar ? "يُحذف حسابك وملفك وأدوارك نهائيًا. يُحتفظ بالمحتوى التحريري وسجل التدقيق دون ربطهما بك. لا يمكن التراجع عن ذلك." : fr
        ? "Votre compte, votre profil et vos rôles sont supprimés définitivement. Les contenus éditoriaux et le journal d'audit sont conservés, sans lien vers vous. Cette action est irréversible."
        : "Your account, profile and roles are permanently deleted. Editorial content and the audit log are kept, without a link to you. This cannot be undone."}</p>
      {error && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{error}</div>}
      <label className="block text-small font-medium">{ar ? `اكتب ${word} للتأكيد` : fr ? `Tapez ${word} pour confirmer` : `Type ${word} to confirm`}
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="mt-1.5 block w-full rounded-md border border-line-strong bg-surface-elevated px-3 py-2.5 text-body" /></label>
      <button type="submit" disabled={typed.trim() !== word || busy} aria-busy={busy}
        className="inline-flex items-center gap-2 rounded-md bg-status-error px-4 py-2.5 text-small font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
        {busy ? (ar ? "جارٍ الحذف…" : fr ? "Suppression…" : "Deleting…") : (ar ? "حذف نهائي" : fr ? "Supprimer définitivement" : "Delete permanently")}
      </button>
    </form>
  );
}

function MyCourses() {
  const { to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const uid = auth.session?.user.id;
  const [data, setData] = useState<{ enr: Enrolment[]; done: Set<string> } | "error" | null>(null);
  useEffect(() => {
    if (!uid) return;
    Promise.all([learningApi.myEnrolments(uid), learningApi.myProgress(uid)])
      .then(([enr, done]) => setData({ enr, done: new Set(done) }), () => setData("error"));
  }, [uid]);
  return (
    <div>
      <h2 className="mb-4 text-h3">{ar ? "دوراتي" : fr ? "Mes formations" : "My courses"}</h2>
      {data === null ? <p className="text-small text-ink-secondary">{ar ? "جارٍ التحميل…" : fr ? "Chargement…" : "Loading…"}</p>
        : data === "error" ? <p role="alert" className="text-small text-status-error">{ar ? "تعذّر تحميل دوراتك." : fr ? "Impossible de charger vos formations." : "Could not load your courses."}</p>
        : data.enr.length === 0 ? <p className="text-small text-ink-secondary">{ar ? "لست مسجّلًا في أي دورة. " : fr ? "Vous n'êtes inscrit·e à aucune formation. " : "You are not enrolled in any course. "}<Link to={to("formation")} className="link">{ar ? "تصفّح الفهرس" : fr ? "Voir le catalogue" : "Browse the catalogue"}</Link></p>
        : <ul className="divide-y divide-line-subtle rounded-lg border hairline bg-surface-elevated">
            {data.enr.map((e) => {
              if (!e.courses) return null;
              const mods = e.courses.course_modules ?? [];
              const n = mods.filter((m) => data.done.has(m.id)).length;
              const t = pick(e.courses, lang);
              return (
                <li key={e.id} className="flex items-center justify-between gap-3 p-4 text-small">
                  <Link to={to("formation", e.courses.slug)} lang={t.lang} className="font-medium hover:text-canopy">{t.text}</Link>
                  <span className="tabular text-caption text-ink-secondary">{n}/{mods.length} {ar ? "وحدات منجزة" : fr ? "modules terminés" : "modules done"}</span>
                </li>
              );
            })}
          </ul>}
    </div>
  );
}

function MyCertificates() {
  const { to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const uid = auth.session?.user.id;
  const [rows, setRows] = useState<Certificate[] | "error" | null>(null);
  useEffect(() => {
    if (!uid) return;
    learningApi.myCertificates(uid).then(setRows, () => setRows("error"));
  }, [uid]);
  if (rows === null || (Array.isArray(rows) && rows.length === 0)) return null;
  return (
    <div>
      <h2 className="mb-4 text-h3">{ar ? "شهاداتي" : fr ? "Mes certificats" : "My certificates"}</h2>
      {rows === "error" ? <p role="alert" className="text-small text-status-error">{ar ? "تعذّر تحميل شهاداتك." : fr ? "Impossible de charger vos certificats." : "Could not load your certificates."}</p>
        : <ul className="divide-y divide-line-subtle rounded-lg border hairline bg-surface-elevated">
            {rows.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-small">
                <Link to={`${to("certificates")}/${c.code}`} className="font-medium hover:text-canopy">{field(c, "course_title", lang).text}</Link>
                <span className="text-caption text-ink-secondary">
                  <span className="font-mono">{c.code}</span>{" · "}
                  {c.revoked_at ? <span className="font-semibold text-status-error">{ar ? "ملغاة" : fr ? "révoqué" : "revoked"}</span> : new Date(c.issued_at).toLocaleDateString(intlLocale(lang))}
                </span>
              </li>
            ))}
          </ul>}
    </div>
  );
}

function MySaved() {
  const { to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const uid = auth.session?.user.id;
  const [rows, setRows] = useState<Opportunity[] | "error" | null>(null);
  useEffect(() => {
    if (!uid) return;
    innovationApi.saved(uid).then((r) => setRows(r.map((x) => x.opportunities).filter((o): o is Opportunity => !!o)), () => setRows("error"));
  }, [uid]);
  return (
    <div>
      <h2 className="mb-4 text-h3">{ar ? "الفرص المحفوظة" : fr ? "Opportunités enregistrées" : "Saved opportunities"}</h2>
      {rows === null ? <p className="text-small text-ink-secondary">{ar ? "جارٍ التحميل…" : fr ? "Chargement…" : "Loading…"}</p>
        : rows === "error" ? <p role="alert" className="text-small text-status-error">{ar ? "تعذّر تحميل فرصك." : fr ? "Impossible de charger vos opportunités." : "Could not load your opportunities."}</p>
        : rows.length === 0 ? <p className="text-small text-ink-secondary">{ar ? "لا توجد فرص محفوظة. " : fr ? "Aucune opportunité enregistrée. " : "No saved opportunities. "}<Link to={to("innovation")} className="link">{ar ? "تصفّح الفرص" : fr ? "Parcourir les opportunités" : "Browse opportunities"}</Link></p>
        : <ul className="divide-y divide-line-subtle rounded-lg border hairline bg-surface-elevated">
            {rows.map((o) => {
              const t = pick(o, lang);
              return (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-small">
                  <Link to={to("innovation", o.slug)} lang={t.lang} className="font-medium hover:text-canopy">{t.text}</Link>
                  <DeadlineBadge o={o} />
                </li>
              );
            })}
          </ul>}
    </div>
  );
}
