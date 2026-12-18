import { field } from "@/i18n/field";
import { intlLocale, type Locale } from "@/i18n/locale";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, BookmarkCheck, CalendarClock, Lightbulb, Search } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { GEO, OPP_KIND, THEMES, labelOf } from "@/content/library";
import { PILLARS } from "@/content/pillars";
import { useAsync } from "@/lib/content";
import { deadlineState, daysUntil, innovationApi, type Opportunity } from "@/lib/innovation";
import { pick } from "@/lib/learning";
import { useAuth } from "@/lib/auth";
import { EmptyState, Notice, PageHeader, Section, StatusPill, Tag, btn } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { SolutionsLabSection } from "@/components/SolutionsTracker";
import { ListSkeleton, LoadError } from "./News";

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
export const fmtDate = (iso: string, lang: Locale) => new Intl.DateTimeFormat(intlLocale(lang), { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));

/** Deadline shown as text + icon, never colour alone. */
export function DeadlineBadge({ o }: { o: Pick<Opportunity, "rolling" | "deadline"> }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const s = deadlineState(o);
  if (s === "rolling") return <span className="inline-flex items-center gap-1 text-caption font-medium text-forest"><CalendarClock aria-hidden className="size-3.5" />{ar ? "ترشيحات مفتوحة باستمرار" : fr ? "Candidatures continues" : "Rolling applications"}</span>;
  if (s === "closed") return <span className="inline-flex items-center gap-1 text-caption font-medium text-ink-secondary"><CalendarClock aria-hidden className="size-3.5" />{ar ? "مغلقة" : fr ? "Clôturé" : "Closed"} · {fmtDate(o.deadline!, lang)}</span>;
  const d = daysUntil(o.deadline!);
  return (
    <span className={"inline-flex items-center gap-1 text-caption font-medium " + (s === "closing" ? "text-status-warning" : "text-ink")}>
      <CalendarClock aria-hidden className="size-3.5" />
      {ar ? "آخر أجل: " : fr ? "Date limite : " : "Deadline: "}{fmtDate(o.deadline!, lang)}
      {s === "closing" && <> · {d === 0 ? (ar ? "اليوم" : fr ? "aujourd'hui" : "today") : ar ? `بعد ${d} ${d === 1 ? "يوم" : d === 2 ? "يومين" : d <= 10 ? "أيام" : "يومًا"}` : fr ? `dans ${d} jour${d > 1 ? "s" : ""}` : `in ${d} day${d > 1 ? "s" : ""}`}</>}
    </span>
  );
}

/** What exists today and what does not: the fund is in preparation, the listed opportunities belong to other organisations. */
export function FundStatusNotice() {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  return (
    <Notice tone="info" title={ar ? "التمويل قيد الإعداد" : fr ? "Financement en préparation" : "Financing in preparation"}>
      {ar ? "المنح الصغيرة والتمويل التحفيزي لدى AGAC قيد الإعداد: لا تُقبل حاليًا أي ترشيحات أو تبرعات، ولم يُعلَن أي مبلغ. أما الفرص المعروضة هنا فتقدّمها منظمات أخرى: لا تختار AGAC المترشحين لها ولا تتقاضى أي رسوم. تحيل كل فرصة إلى الصفحة الرسمية للجهة المنظِّمة، وهي المرجع، ولا تُنشر إلا بعد أن يتحقق الفريق منها."
        : fr ? "Les micro-subventions et le financement catalytique de l'AGAC sont en préparation : aucune candidature ni aucun don n'est reçu à ce jour, et aucun montant n'est annoncé. Les opportunités présentées ici sont offertes par d'autres organismes : l'AGAC ne sélectionne pas ces candidatures et ne perçoit aucun frais. Chaque fiche renvoie à la page officielle de l'organisme, qui fait foi ; elle n'est publiée qu'après vérification par l'équipe."
        : "AGAC's micro-grants and catalytic financing are in preparation: no applications or donations are accepted yet, and no amount has been announced. The opportunities shown here are offered by other organisations: AGAC does not select applicants for them and charges no fee. Each listing links to the organiser's official page, which is authoritative; it is published only after the team has checked it."}
    </Notice>
  );
}

export function SaveButton({ o, saved, onChange }: { o: Opportunity; saved: boolean; onChange: (saved: boolean) => void }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  if (!auth.session) return null;
  const title = pick(o, lang).text;
  return (
    <button type="button" aria-pressed={saved} disabled={busy} className={btn("ghost", "sm") + " relative z-10"}
      onClick={async () => { setBusy(true); try { saved ? await innovationApi.unsave(o.id, auth.session!.user.id) : await innovationApi.save(o.id); onChange(!saved); } finally { setBusy(false); } }}>
      {saved ? <BookmarkCheck aria-hidden className="size-4" /> : <Bookmark aria-hidden className="size-4" />}
      {saved ? (ar ? "محفوظة" : fr ? "Enregistrée" : "Saved") : (ar ? "حفظ" : fr ? "Enregistrer" : "Save")}<span className="sr-only"> : {title}</span>
    </button>
  );
}

export default function Innovation() {
  const { t, to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const p = PILLARS.find((x) => x.id === "innovation")!;
  const res = useAsync(() => innovationApi.publicOpportunities(), []);
  const uid = auth.session?.user.id ?? null;
  const [savedIds, setSavedIds] = useState<string[]>([]);
  useEffect(() => { if (!uid) { setSavedIds([]); return; } innovationApi.savedIds(uid).then(setSavedIds, () => setSavedIds([])); }, [uid]);
  const [q, setQ] = useState(""); const [kind, setKind] = useState(""); const [theme, setTheme] = useState(""); const [geo, setGeo] = useState(""); const [showClosed, setShowClosed] = useState(false);
  const all = res.data ?? [];
  const facets = useMemo(() => ({ themes: [...new Set(all.flatMap((o) => o.themes))], geos: [...new Set(all.flatMap((o) => o.geographies))], kinds: [...new Set(all.map((o) => o.kind))] }), [all]);
  const list = all.filter((o) => (showClosed || deadlineState(o) !== "closed") && (!kind || o.kind === kind) && (!theme || o.themes.includes(theme)) && (!geo || o.geographies.includes(geo)) &&
    (!q.trim() || norm([o.title_fr, o.title_en, o.title_ar ?? "", o.summary_fr ?? "", o.summary_en ?? "", o.organiser].join(" ")).includes(norm(q.trim()))));
  const closedCount = all.filter((o) => deadlineState(o) === "closed").length;
  const select = "h-10 rounded-md border border-line-strong bg-surface-elevated px-2 text-small";

  return (
    <>
      <Seo title={t(p.name)} description={t(p.summary)} />
      <PageHeader scene="solutions" eyebrow={`${p.index} · ${t(p.tagline)}`} title={t(p.name)} lead={t(p.summary)}>
        <div className="flex flex-wrap gap-2 pt-2"><StatusPill status={p.status} /><Tag>{t(p.phase)}</Tag></div>
      </PageHeader>
      <Section className="!pt-10">
        <div className="mb-10 grid gap-4 md:grid-cols-2">
          <article aria-labelledby="fund-title" className="flex flex-col gap-3 rounded-lg border hairline bg-surface-elevated p-6">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="eyebrow">{ar ? "آلية التمويل" : fr ? "Mécanisme de financement" : "Financing mechanism"}</p><StatusPill status="planned" /></div>
            <h2 id="fund-title" className="text-h3">{ar ? "منح صغيرة وتمويل تحفيزي" : fr ? "Micro-subventions et financement catalytique" : "Micro-grants and catalytic financing"}</h2>
            <p className="text-small text-ink-secondary">{ar ? "منح صغيرة لاختبار الحلول المحلية، ثم تمويل تحفيزي لتنفيذها وتوسيعها. تُعلَن القواعد ومعايير الأهلية وطريقة الترشّح هنا عند إطلاق التمويل." : fr ? "Des micro-subventions pour tester des solutions locales, puis un financement catalytique pour les mettre en œuvre et les étendre. Le règlement, les critères d'éligibilité et la procédure de candidature seront publiés ici au lancement du financement." : "Micro-grants to test local solutions, then catalytic financing to implement and scale them. Rules, eligibility criteria and the application process will be published here when financing opens."}</p>
          </article>
          <article aria-labelledby="market-title" className="flex flex-col gap-3 rounded-lg border hairline bg-surface-elevated p-6">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="eyebrow">{ar ? "منظومة الابتكار" : fr ? "Écosystème d'innovation" : "Innovation ecosystem"}</p><StatusPill status="preview" /></div>
            <h2 id="market-title" className="text-h3">{ar ? "الابتكارات والفرص والسوق" : fr ? "Innovations, opportunités et market place" : "Innovations, opportunities and market place"}</h2>
            <p className="text-small text-ink-secondary">{ar ? "دليل الفرص المُتحقَّق منها (دعوات، جوائز، منح دراسية، مساعدة تقنية)، ومختبر AGAC للحلول المناخية الذي يرصد المشاريع المناخية التي يقودها الشباب، مع التمييز بين ما يُفيد به الفريق وما تحقّقت منه جهة مستقلة." : fr ? "L'annuaire des opportunités vérifiées (appels, prix, bourses, assistance technique) et l'AGAC Climate Solutions Lab, qui recense les projets climatiques portés par des jeunes en distinguant ce que déclare l'équipe de ce qu'un organisme indépendant a vérifié." : "The directory of verified opportunities (calls, awards, scholarships, technical assistance) and the AGAC Climate Solutions Lab, which lists youth-led climate projects and keeps what the team reports apart from what an independent organisation has verified."}</p>
            <div className="mt-auto flex flex-wrap gap-x-5 gap-y-1"><a href="#solutions-lab" className="link inline-flex min-h-6 items-center text-small font-medium">{ar ? "مختبر الحلول المناخية" : fr ? "Climate Solutions Lab" : "Climate Solutions Lab"}</a><a href="#opportunities-title" className="link inline-flex min-h-6 items-center text-small font-medium">{ar ? "تصفّح الفرص" : fr ? "Parcourir les opportunités" : "Browse opportunities"}</a></div>
          </article>
        </div>
        <div className="mb-12 max-w-3xl"><FundStatusNotice /></div>
        <SolutionsLabSection />
        <h2 id="opportunities-title" className="mb-6 scroll-mt-24 text-h2">{ar ? "فرص مُتحقَّق منها" : fr ? "Opportunités vérifiées" : "Verified opportunities"}</h2>
        {res.status === "unavailable" ? (
          <EmptyState icon={Lightbulb} title={ar ? "الدليل غير متصل" : fr ? "Annuaire non connecté" : "Directory not connected"}>
            {ar ? "ستظهر الفرص حين يعمل خادم البنية التحتية. لا تُعرض أي فرص وهمية." : fr ? "Les opportunités s'afficheront lorsque le serveur de l'infrastructure sera en service. Aucune opportunité fictive n'est présentée." : "Opportunities will appear once the infrastructure server is live. No placeholder opportunities are shown."}
          </EmptyState>
        ) : (
          <>
            <div className="mb-6 grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
              <label className="relative block"><span className="sr-only">{ar ? "البحث في الفرص" : fr ? "Rechercher une opportunité" : "Search opportunities"}</span>
                <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-secondary" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={ar ? "العنوان، الجهة المنظِّمة، الملخص…" : fr ? "Titre, organisme, résumé…" : "Title, organiser, summary…"} className="h-10 w-full rounded-md border border-line-strong bg-surface-elevated ps-9 pe-3 text-small" />
              </label>
              <select aria-label={ar ? "نوع الفرصة" : fr ? "Type d'opportunité" : "Opportunity type"} value={kind} onChange={(e) => setKind(e.target.value)} className={select}><option value="">{ar ? "جميع الأنواع" : fr ? "Tous les types" : "All types"}</option>{facets.kinds.map((k) => <option key={k} value={k}>{labelOf(OPP_KIND, k, lang)}</option>)}</select>
              <select aria-label={ar ? "الموضوع" : fr ? "Thème" : "Theme"} value={theme} onChange={(e) => setTheme(e.target.value)} className={select}><option value="">{ar ? "جميع المواضيع" : fr ? "Tous les thèmes" : "All themes"}</option>{facets.themes.map((k) => <option key={k} value={k}>{labelOf(THEMES, k, lang)}</option>)}</select>
              <select aria-label={ar ? "النطاق الجغرافي" : fr ? "Zone géographique" : "Geography"} value={geo} onChange={(e) => setGeo(e.target.value)} className={select}><option value="">{ar ? "جميع المناطق" : fr ? "Toutes zones" : "All regions"}</option>{facets.geos.map((k) => <option key={k} value={k}>{labelOf(GEO, k, lang)}</option>)}</select>
            </div>
            {closedCount > 0 && (
              <label className="mb-4 inline-flex items-center gap-2 text-small"><input type="checkbox" className="accent-canopy" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} />{ar ? `عرض الفرص المغلقة (${closedCount})` : fr ? `Afficher les opportunités clôturées (${closedCount})` : `Show closed opportunities (${closedCount})`}</label>
            )}
            {res.status === "loading" && <ListSkeleton />}
            {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
            {res.status === "ready" && (
              <>
                <p className="mb-4 text-small text-ink-secondary" aria-live="polite"><span className="font-semibold tabular text-ink">{list.length}</span> {ar ? "فرصة (فرص)" : fr ? "opportunité(s)" : "opportunity(ies)"}</p>
                {list.length === 0
                  ? <EmptyState icon={Lightbulb} title={all.length ? (ar ? "لا توجد فرصة مطابقة" : fr ? "Aucune opportunité ne correspond" : "No opportunity matches") : (ar ? "لم تُنشر أي فرص بعد" : fr ? "Aucune opportunité publiée pour le moment" : "No opportunities published yet")}>{all.length ? (ar ? "عدّل البحث أو المرشّحات." : fr ? "Modifiez la recherche ou les filtres." : "Adjust the search or filters.") : (ar ? "تُنشر كل فرصة بعد التحقق من الصفحة الرسمية للجهة المنظِّمة." : fr ? "Chaque opportunité est publiée après vérification de la page officielle de l'organisme." : "Each opportunity is published after the organiser's official page has been checked.")}</EmptyState>
                  : <ul className="grid gap-4 md:grid-cols-2">{list.map((o) => <OppCard key={o.id} o={o} saved={savedIds.includes(o.id)} onSaved={(s) => setSavedIds((ids) => s ? [...ids, o.id] : ids.filter((x) => x !== o.id))} />)}</ul>}
              </>
            )}
          </>
        )}
        <div className="mt-14 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="mb-4 text-h3">{ar ? "إمكانات الوحدة" : fr ? "Capacités du module" : "Module capabilities"}</h2>
            <ul className="divide-y divide-line-subtle rounded-md border hairline bg-surface-elevated">
              {p.capabilities.map((c, i) => <li key={i} className="flex items-center justify-between gap-4 p-4 text-small"><span>{t(c.label)}</span><StatusPill status={c.status} /></li>)}
            </ul>
          </div>
          <Notice tone="info" className="self-start" title={ar ? "اقترح فرصة" : fr ? "Signaler une opportunité" : "Suggest an opportunity"}>
            {ar ? "تعرف دعوة أو منحة أو برنامجًا مفيدًا؟ أرسل إلينا رابط صفحته الرسمية: سيتحقق منه الفريق قبل أي نشر." : fr ? "Vous connaissez un appel, une bourse ou un programme utile ? Envoyez-nous le lien vers sa page officielle : l'équipe la vérifiera avant toute publication." : "Know a useful call, scholarship or programme? Send us the link to its official page: the team will check it before anything is published."}
            {" "}<Link to={to("contact")} className="link">{ar ? "اتصل بنا" : fr ? "Nous écrire" : "Contact us"}</Link>
          </Notice>
        </div>
      </Section>
    </>
  );
}

function OppCard({ o, saved, onSaved }: { o: Opportunity; saved: boolean; onSaved: (s: boolean) => void }) {
  const { to, lang } = useLocale();
  const title = pick(o, lang);
  const summary = field(o, "summary", lang).text ?? "";
  return (
    <li className="group relative flex flex-col rounded-lg border hairline bg-surface-elevated p-5 hover:shadow-lg">
      <div className="flex flex-wrap items-center gap-2"><Tag tone="climate">{labelOf(OPP_KIND, o.kind, lang)}</Tag>{o.geographies.slice(0, 3).map((g) => <Tag key={g}>{labelOf(GEO, g, lang)}</Tag>)}</div>
      <h3 className="mt-3 text-h3" lang={title.lang}><Link to={to("innovation", o.slug)} className="after:absolute after:inset-0">{title.text}</Link></h3>
      <p className="mt-1 text-small font-medium text-ink-secondary">{o.organiser}</p>
      {summary && <p className="mt-2 line-clamp-3 text-small text-ink-secondary">{summary}</p>}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4"><DeadlineBadge o={o} /><SaveButton o={o} saved={saved} onChange={onSaved} /></div>
    </li>
  );
}
