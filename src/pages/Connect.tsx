import { field } from "@/i18n/field";
import type { Locale } from "@/i18n/locale";
import type { L } from "@/i18n/locale";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BadgeCheck, MessagesSquare, Search, Users } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { LANG_NAME, THEMES, labelOf } from "@/content/library";
import { PILLARS } from "@/content/pillars";
import { CONTENT_AVAILABLE, useAsync } from "@/lib/content";
import { connectApi, type DirectoryEntry } from "@/lib/connect";
import { useAuth } from "@/lib/auth";
import { EmptyState, Notice, PageHeader, Section, StatusPill, Tag } from "@/components/ui";
import { GOV_AI } from "@/content/governanceAI";
import { Boxes, BrainCircuit, Landmark } from "lucide-react";
import { Seo } from "@/components/layout/Seo";
import { ListSkeleton, LoadError } from "./News";
import { AlumniMentoringSection } from "@/components/AlumniMentoring";

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
export const ROLE_PUBLIC: Record<string, L> = {
  leader: { fr: "Jeune leader", en: "Young leader", ar: "قائد شاب" }, researcher: { fr: "Chercheur·e", en: "Researcher", ar: "باحث" },
  expert: { fr: "Expert·e vérifié·e", en: "Verified expert", ar: "خبير مُعتمَد" }, trainer: { fr: "Formateur·rice", en: "Trainer", ar: "مدرّب" }, partner: { fr: "Partenaire", en: "Partner", ar: "شريك" },
};
export const regionName = (code: string | null, lang: Locale) => {
  if (!code) return null;
  try { return new Intl.DisplayNames([lang], { type: "region" }).of(code) ?? code; } catch { return code; }
};

const GOV_ICON = { policy: BrainCircuit, twin: Boxes, identity: BadgeCheck, diplomacy: Landmark };

export default function Connect() {
  const { t, to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const p = PILLARS.find((x) => x.id === "connect")!;
  // Re-query when the session changes: signed-in members see 'members' profiles too.
  const dir = useAsync(() => connectApi.directory(), [auth.session?.user.id ?? null]);
  const coms = useAsync(() => connectApi.communities(), []);
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? ""); const [theme, setTheme] = useState(""); const [country, setCountry] = useState(""); const [verified, setVerified] = useState(false);
  const all = dir.data ?? [];
  const facets = useMemo(() => ({ themes: [...new Set(all.flatMap((d) => d.expertise))], countries: [...new Set(all.map((d) => d.country_code).filter(Boolean) as string[])] }), [all]);
  const list = all.filter((d) => (!theme || d.expertise.includes(theme)) && (!country || d.country_code === country) && (!verified || d.verified_expert) &&
    (!q.trim() || norm([d.display_name, d.headline ?? "", d.organisation ?? "", d.bio ?? ""].join(" ")).includes(norm(q.trim()))));
  const select = "h-10 rounded-md border border-line-strong bg-surface-elevated px-2 text-small";

  return (
    <>
      <Seo title={t(p.name)} description={t(p.summary)} />
      <PageHeader scene="solutions" eyebrow={`${p.index} · ${t(p.tagline)}`} title={t(p.name)} lead={t(p.summary)}>
        <div className="flex flex-wrap gap-2 pt-2"><StatusPill status={p.status} /><Tag>{t(p.phase)}</Tag></div>
      </PageHeader>

      <Section className="!pt-10" aria-labelledby="dir-title">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-2">
            <h2 id="dir-title" className="text-h2">{ar ? "دليل الأعضاء والخبراء" : fr ? "Annuaire des membres et experts" : "Member and expert directory"}</h2>
            <p className="text-ink-secondary">{ar ? "لا يظهر هنا إلا من اختار الإدراج. يمنح فريق AGAC شارة «خبير مُعتمَد»، ولا تُمنح بالتصريح الذاتي أبدًا." : fr ? "Seules les personnes qui l'ont choisi apparaissent ici. Le badge « expert·e vérifié·e » est attribué par l'équipe AGAC, jamais auto-déclaré." : "Only people who chose to be listed appear here. The “verified expert” badge is granted by the AGAC team, never self-declared."}</p>
          </div>
          {auth.available && (auth.session
            ? <Link to={to("workspace")} className="link text-small">{ar ? "إدارة ملفي وظهوري" : fr ? "Gérer mon profil et ma visibilité" : "Manage my profile and visibility"}</Link>
            : <Link to={to("signin")} className="link text-small">{ar ? "سجّل الدخول لرؤية الملفات المخصّصة للأعضاء" : fr ? "Connectez-vous pour voir les profils réservés aux membres" : "Sign in to see members-only profiles"}</Link>)}
        </div>
        {!CONTENT_AVAILABLE ? (
          <EmptyState icon={Users} title={ar ? "الدليل غير متصل" : fr ? "Annuaire non connecté" : "Directory not connected"}>{ar ? "سيظهر الدليل حين يعمل خادم البنية التحتية. لا تُعرض أي ملفات وهمية." : fr ? "L'annuaire s'affichera lorsque le serveur de l'infrastructure sera en service. Aucun profil fictif n'est présenté." : "The directory will appear once the infrastructure server is live. No placeholder profiles are shown."}</EmptyState>
        ) : (
          <>
            <div className="mb-6 grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
              <label className="relative block"><span className="sr-only">{ar ? "البحث في الدليل" : fr ? "Rechercher dans l'annuaire" : "Search the directory"}</span>
                <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-secondary" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={ar ? "الاسم، الوظيفة، المنظمة…" : fr ? "Nom, fonction, organisation…" : "Name, role, organisation…"} className="h-10 w-full rounded-md border border-line-strong bg-surface-elevated ps-9 pe-3 text-small" />
              </label>
              <select aria-label={ar ? "الخبرة" : fr ? "Expertise" : "Expertise"} value={theme} onChange={(e) => setTheme(e.target.value)} className={select}><option value="">{ar ? "جميع الخبرات" : fr ? "Toutes expertises" : "All expertise"}</option>{facets.themes.map((k) => <option key={k} value={k}>{labelOf(THEMES, k, lang)}</option>)}</select>
              <select aria-label={ar ? "البلد" : fr ? "Pays" : "Country"} value={country} onChange={(e) => setCountry(e.target.value)} className={select}><option value="">{ar ? "جميع البلدان" : fr ? "Tous pays" : "All countries"}</option>{facets.countries.map((k) => <option key={k} value={k}>{regionName(k, lang)}</option>)}</select>
              <label className="flex h-10 items-center gap-2 rounded-md border border-line-strong bg-surface-elevated px-3 text-small"><input type="checkbox" className="accent-canopy" checked={verified} onChange={(e) => setVerified(e.target.checked)} />{ar ? "الخبراء المعتمدون" : fr ? "Experts vérifiés" : "Verified experts"}</label>
            </div>
            {dir.status === "loading" && <ListSkeleton />}
            {dir.status === "error" && <LoadError error={dir.error} onRetry={dir.reload} />}
            {dir.status === "ready" && (
              <>
                <p className="mb-4 text-small text-ink-secondary" aria-live="polite"><span className="font-semibold tabular text-ink">{list.length}</span> {ar ? "ملف (ملفات)" : fr ? "profil(s)" : "profile(s)"}</p>
                {list.length === 0
                  ? <EmptyState icon={Users} title={all.length ? (ar ? "لا يوجد ملف مطابق" : fr ? "Aucun profil ne correspond" : "No profile matches") : (ar ? "لا توجد ملفات مدرجة بعد" : fr ? "Aucun profil publié pour le moment" : "No profiles listed yet")}>{all.length ? (ar ? "عدّل البحث أو المرشّحات." : fr ? "Modifiez la recherche ou les filtres." : "Adjust the search or filters.") : (ar ? "يختار الأعضاء الإدراج من «مساحتي»." : fr ? "Les membres choisissent d'apparaître depuis « Mon espace »." : "Members choose to be listed from “My workspace”.")}</EmptyState>
                  : <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((d) => <ProfileCard key={d.id} d={d} />)}</ul>}
              </>
            )}
          </>
        )}
      </Section>

      <Section tone="white" className="border-y hairline" aria-labelledby="com-title">
        <h2 id="com-title" className="mb-2 text-h2">{ar ? "المجتمعات الموضوعية" : fr ? "Communautés thématiques" : "Thematic communities"}</h2>
        <p className="mb-6 max-w-2xl text-ink-secondary">{ar ? "فضاءات نقاش مخصّصة للأعضاء، يُشرف عليها وفق ميثاق المجتمع." : fr ? "Des espaces d'échange réservés aux membres, modérés selon la charte de la communauté." : "Members-only discussion spaces, moderated under the community charter."}</p>
        {!CONTENT_AVAILABLE ? <EmptyState icon={MessagesSquare} title={ar ? "المجتمعات غير متصلة" : fr ? "Communautés non connectées" : "Communities not connected"}>{ar ? "ستظهر المجتمعات حين يعمل الخادم." : fr ? "Les communautés s'afficheront lorsque le serveur sera en service." : "Communities will appear once the server is live."}</EmptyState>
          : coms.status === "loading" ? <ListSkeleton rows={2} />
          : coms.status === "error" ? <LoadError error={coms.error} onRetry={coms.reload} />
          : !(coms.data ?? []).length ? <EmptyState icon={MessagesSquare} title={ar ? "لا توجد مجتمعات مفتوحة بعد" : fr ? "Aucune communauté ouverte pour le moment" : "No communities open yet"}>{ar ? "ينشئ فريق AGAC المجتمعات ويصادق عليها." : fr ? "Les communautés sont créées et validées par l'équipe AGAC." : "Communities are created and validated by the AGAC team."}</EmptyState>
          : <ul className="grid gap-4 md:grid-cols-2">
              {(coms.data ?? []).map((c) => (
                <li key={c.id} className="group relative rounded-lg border hairline bg-surface-elevated p-5 hover:shadow-lg">
                  {c.theme && <Tag tone="water">{labelOf(THEMES, c.theme, lang)}</Tag>}
                  <h3 className="mt-2 text-h3"><Link to={to("connect", c.slug)} className="after:absolute after:inset-0">{field(c, "name", lang).text}</Link></h3>
                  <p className="mt-1 line-clamp-2 text-small text-ink-secondary">{field(c, "description", lang).text}</p>
                  <p className="mt-3 inline-flex items-center gap-1.5 text-caption text-ink-secondary"><Users aria-hidden className="size-3.5" />{c.member_count} {ar ? "عضو (أعضاء)" : fr ? "membre(s)" : "member(s)"}</p>
                </li>
              ))}
            </ul>}
      </Section>

      <Section id="anciens-mentorat" labelledBy="alumni-title">
        <div className="mb-8 max-w-measure space-y-3">
          <p className="eyebrow">{ar ? "شبكة AGAC" : fr ? "Réseau AGAC" : "AGAC network"}</p>
          <h2 id="alumni-title" className="text-h2">{ar ? "الخريجون والإرشاد" : fr ? "Anciens et mentorat" : "Alumni and mentoring"}</h2>
          <p className="text-body-lg text-ink-secondary">{ar ? "شبكة تجمع المشاركين في دورات الأكاديمية، وإرشاد يقدّمه خريجون وخبراء معتمدون. تُفتح بعد أن تصادق ISEC CHAD على سياسة الموافقة وسياسة حماية الطفل." : fr ? "Un réseau qui rassemble les participants des éditions de l'Académie, et un mentorat assuré par des anciens et des experts reconnus. Il ouvre après la validation par ISEC CHAD de sa politique de consentement et de sa politique de protection de l'enfance." : "A network bringing together participants of the Academy's editions, and mentoring by alumni and recognised experts. It opens once ISEC CHAD has validated its consent policy and its child-protection policy."}</p>
        </div>
        <AlumniMentoringSection />
      </Section>

      <Section id="ia-gouvernance" tone="white" className="border-y hairline" labelledBy="gov-ai-title">
        <div className="max-w-measure space-y-3">
          <p className="eyebrow">{t(GOV_AI.eyebrow)}</p>
          <h2 id="gov-ai-title" className="text-h2">{t(GOV_AI.title)}</h2>
          <p className="text-body-lg text-ink-secondary">{t(GOV_AI.lead)}</p>
        </div>
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {GOV_AI.items.map((g) => {
            const Icon = GOV_ICON[g.icon];
            return (
              <li key={g.id} id={g.id} className="flex flex-col gap-3 rounded-lg border hairline bg-surface-elevated p-6">
                <div className="flex items-start justify-between gap-3">
                  <span aria-hidden className="grid size-10 place-items-center rounded-md bg-sand text-forest"><Icon className="size-5" /></span>
                  <StatusPill status={g.status} />
                </div>
                <div>
                  <p className="text-meta font-semibold uppercase text-ink-secondary">{t(g.kind)}</p>
                  <h3 className="mt-1 text-h3" lang={lang === "en" ? undefined : "en"}>{t(g.name)}</h3>
                </div>
                <p className="text-small text-ink-secondary">{t(g.body)}</p>
                {"note" in g && g.note && <p className="mt-auto border-t hairline pt-3 text-caption text-ink-secondary">{t(g.note)} <Link to={to("certificates")} className="link">{ar ? "التحقق من شهادة" : fr ? "Vérifier un certificat" : "Verify a certificate"}</Link></p>}
              </li>
            );
          })}
        </ul>
        <Notice tone="info" className="mt-6 max-w-3xl" title={ar ? "قيد الإعداد" : fr ? "En préparation" : "In preparation"}>{t(GOV_AI.status)}</Notice>
      </Section>

      <Section>
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="mb-4 text-h3">{ar ? "إمكانات الوحدة" : fr ? "Capacités du module" : "Module capabilities"}</h2>
            <ul className="divide-y divide-line-subtle rounded-md border hairline bg-surface-elevated">
              {p.capabilities.map((c, i) => <li key={i} className="flex items-center justify-between gap-4 p-4 text-small"><span>{t(c.label)}</span><StatusPill status={c.status} /></li>)}
            </ul>
          </div>
          <Notice tone="integrity" title={ar ? "الخصوصية والميثاق" : fr ? "Confidentialité et charte" : "Privacy and charter"}>
            {ar ? "لا يُعرض أي بريد إلكتروني أو بيانات اتصال. نقاشات المجتمعات مرئية لأعضائها فقط؛ يمكن الإبلاغ عن كل منشور، ويمكن للمشرفين إخفاؤه. الاحترام، ذكر المصادر، لا تحرّش ولا استدراج." : fr ? "Aucune adresse e-mail ni donnée de contact n'est affichée. Les échanges dans les communautés ne sont visibles que par leurs membres ; chaque message peut être signalé, et les modérateur·rice·s peuvent le masquer. Respect, sources citées, pas de harcèlement ni de démarchage." : "No e-mail address or contact details are shown. Community discussions are visible to their members only; every post can be reported, and moderators can hide it. Respect, cite sources, no harassment or solicitation."}
          </Notice>
        </div>
      </Section>
    </>
  );
}

function ProfileCard({ d }: { d: DirectoryEntry }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const initials = d.display_name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <li className="flex flex-col rounded-lg border hairline bg-surface-elevated p-5">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-sand font-semibold text-moss-ink">{initials}</span>
        <div className="min-w-0">
          <h3 className="text-h3 leading-tight">{d.display_name}</h3>
          {d.headline && <p className="text-small text-ink-secondary">{d.headline}</p>}
          {d.organisation && <p className="text-caption text-ink-secondary">{d.organisation}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {d.verified_expert && <span className="inline-flex items-center gap-1 rounded bg-canopy px-1.5 py-0.5 text-caption font-medium text-lime"><BadgeCheck aria-hidden className="size-3.5" />{ar ? "خبير مُعتمَد" : fr ? "Expert·e vérifié·e" : "Verified expert"}</span>}
        {d.public_roles.filter((r) => r !== "expert").map((r) => <Tag key={r}>{ROLE_PUBLIC[r]?.[lang] ?? r}</Tag>)}
        {d.country_code && <Tag>{regionName(d.country_code, lang)}</Tag>}
      </div>
      {d.bio && <p className="mt-3 line-clamp-4 text-small">{d.bio}</p>}
      {(d.expertise.length > 0 || d.languages.length > 0) && (
        <div className="mt-auto space-y-1 pt-3 text-caption text-ink-secondary">
          {d.expertise.length > 0 && <p>{ar ? "الخبرة: " : fr ? "Expertise : " : "Expertise: "}{d.expertise.map((x) => labelOf(THEMES, x, lang)).join(", ")}</p>}
          {d.languages.length > 0 && <p>{ar ? "اللغات: " : fr ? "Langues : " : "Languages: "}{d.languages.map((x) => labelOf(LANG_NAME, x, lang)).join(", ")}</p>}
        </div>
      )}
    </li>
  );
}
