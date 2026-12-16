import type { Locale } from "@/i18n/locale";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { GEO, LANG_NAME, OPP_KIND, THEMES, labelOf, type OpportunityKind } from "@/content/library";
import { CONTENT_AVAILABLE, slugify, useAsync, type EditorialStatus } from "@/lib/content";
import { daysUntil, innovationApi, type Opportunity } from "@/lib/innovation";
import { pick } from "@/lib/learning";
import { useAuth } from "@/lib/auth";
import { RequireAuth } from "@/components/auth";
import { Button, EmptyState, Section, btn } from "@/components/ui";
import { Drawer, RoleNotice, ServerOnly, StatusBadge, WorkflowActions, errMsg, inputCls } from "@/components/editorial";
import { Seo } from "@/components/layout/Seo";
import { DeadlineBadge } from "./Innovation";
import { ListSkeleton, LoadError } from "./News";

const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** Mirrors the database publish guard so the reason is visible before the server refuses. */
export function opportunityBlockers(o: Partial<Opportunity>, lang: Locale): string[] {
  const fr = lang === "fr", ar = lang === "ar";
  const out: string[] = [];
  if (!o.title_fr?.trim() || !o.title_en?.trim()) out.push(ar ? "العناوين بالفرنسية والإنجليزية" : fr ? "titres FR et EN" : "FR and EN titles");
  if (!o.summary_fr?.trim() || !o.summary_en?.trim()) out.push(ar ? "الملخصات بالفرنسية والإنجليزية" : fr ? "résumés FR et EN" : "FR and EN summaries");
  if (!o.organiser?.trim()) out.push(ar ? "الجهة المنظِّمة" : fr ? "organisme" : "organiser");
  if (!o.official_url) out.push(ar ? "الصفحة الرسمية" : fr ? "page officielle" : "official page");
  if (!o.deadline && !o.rolling) out.push(ar ? "آخر أجل" : fr ? "date limite" : "deadline");
  if (!o.themes?.length) out.push(ar ? "الموضوع" : fr ? "thème" : "theme");
  if (!o.source_checked_on) out.push(ar ? "تاريخ التحقق" : fr ? "date de vérification" : "check date");
  else if (daysUntil(o.source_checked_on) < -90) out.push(ar ? "مرّ على التحقق أكثر من 90 يومًا" : fr ? "vérification de plus de 90 jours" : "check older than 90 days");
  return out;
}

export default function AdminOpportunities() {
  const { lang } = useLocale();
  if (!CONTENT_AVAILABLE) return <ServerOnly title={lang === "ar" ? "إدارة الفرص" : lang === "fr" ? "Gestion des opportunités" : "Opportunity management"} />;
  return <RequireAuth need="staff"><Inner /></RequireAuth>;
}

function Inner() {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const res = useAsync(() => innovationApi.staffOpportunities(), []);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const say = (m: string) => { setFlash(m); setTimeout(() => setFlash(null), 6000); };
  const guard = async (fn: () => Promise<void>, okText: string) => { try { await fn(); say(okText); res.reload(); } catch (e) { say(errMsg(e, lang)); } };
  const rows = res.data ?? [];
  const current = editing && editing !== "new" ? rows.find((o) => o.id === editing) : undefined;

  return (
    <>
      <Seo title={ar ? "إدارة الفرص" : fr ? "Gestion des opportunités" : "Opportunity management"} noindex />
      <Section className="!pt-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow">CMS · Innovations, Opportunities & Market Place</p><h1 className="text-h1">{ar ? "الفرص" : fr ? "Opportunités" : "Opportunities"}</h1></div>
          <Button onClick={() => setEditing("new")}><Plus aria-hidden className="size-4" />{ar ? "فرصة جديدة" : fr ? "Nouvelle opportunité" : "New opportunity"}</Button>
        </div>
        <RoleNotice isAdmin={auth.isAdmin} />
        <p className="mt-3 max-w-3xl text-small text-ink-secondary">{ar ? "لا تنشر إلا الفرص التي تقدّمها منظمات أخرى، بعد التحقق من صفحتها الرسمية. تمويل AGAC قيد الإعداد ولا يُعلَن عنه هنا." : fr ? "Publiez uniquement des opportunités offertes par d'autres organismes, après avoir vérifié leur page officielle. Le financement de l'AGAC est en préparation et n'est pas annoncé ici." : "Only publish opportunities offered by other organisations, after checking their official page. AGAC financing is in preparation and is not announced here."}</p>
        <div role="status" aria-live="polite" className="min-h-[1.5rem] text-small font-medium text-forest">{flash}</div>
        {res.status === "loading" && <ListSkeleton />}
        {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
        {res.status === "ready" && rows.length === 0 && <EmptyState title={ar ? "لا توجد فرص بعد" : fr ? "Aucune opportunité" : "No opportunities yet"}>{ar ? "أضف فرصة انطلاقًا من صفحتها الرسمية." : fr ? "Ajoutez une opportunité à partir de sa page officielle." : "Add an opportunity from its official page."}</EmptyState>}
        {res.status === "ready" && rows.length > 0 && (
          <div className="relative overflow-x-auto rounded-lg border hairline bg-surface-elevated">
            <table className="w-full min-w-[820px] text-start text-small">
              <caption className="sr-only">{ar ? "الفرص" : fr ? "Opportunités" : "Opportunities"}</caption>
              <thead className="border-b hairline bg-ivory text-caption uppercase tracking-wide text-ink-secondary">
                <tr><th scope="col" className="p-3">{ar ? "فرصة" : fr ? "Opportunité" : "Opportunity"}</th><th scope="col" className="p-3">{ar ? "الحالة" : fr ? "Statut" : "Status"}</th><th scope="col" className="p-3">{ar ? "عمليات التحقق" : fr ? "Contrôles" : "Checks"}</th><th scope="col" className="p-3 text-end">Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((o) => {
                  const missing = opportunityBlockers(o, lang);
                  const title = pick(o, lang);
                  return (
                    <tr key={o.id} className="border-b hairline align-top last:border-0">
                      <th scope="row" className="p-3 text-start font-medium"><span lang={title.lang}>{title.text || (ar ? "(بلا عنوان)" : fr ? "(sans titre)" : "(untitled)")}</span>
                        <span className="block text-caption font-normal text-ink-secondary">{labelOf(OPP_KIND, o.kind, lang)} · {o.organiser || (ar ? "الجهة المنظِّمة غير محددة" : fr ? "Organisateur non renseigné" : "Organiser not given")}</span>
                        {(o.deadline || o.rolling) && <span className="block font-normal"><DeadlineBadge o={o} /></span>}</th>
                      <td className="p-3"><StatusBadge s={o.status} /></td>
                      <td className="p-3 text-caption">{missing.length ? <span className="text-status-error">✕ {ar ? "ناقص: " : fr ? "Manque : " : "Missing: "}{missing.join(", ")}</span> : <span className="text-forest">✓ {ar ? "جاهز للنشر" : fr ? "Prête à publier" : "Ready to publish"}</span>}</td>
                      <td className="p-3"><div className="flex flex-wrap justify-end gap-1.5">
                        <button type="button" className={btn("ghost", "sm")} onClick={() => setEditing(o.id)}><Pencil aria-hidden className="size-3.5" />{ar ? "تعديل" : fr ? "Modifier" : "Edit"}</button>
                        <WorkflowActions status={o.status} isAdmin={auth.isAdmin} blocked={missing.length ? (ar ? "فرصة غير مكتملة" : fr ? "Opportunité incomplète" : "Incomplete opportunity") : null}
                          onStatus={(s: EditorialStatus) => guard(() => innovationApi.setStatus(o.id, s), `${title.text} → ${s}`)} />
                        {auth.isAdmin && <button type="button" className={btn("ghost", "sm")} onClick={() => confirm(ar ? "حذف هذه الفرصة نهائيًا؟" : fr ? "Supprimer définitivement cette opportunité ?" : "Permanently delete this opportunity?") && guard(() => innovationApi.remove(o.id), ar ? "حُذفت الفرصة." : fr ? "Opportunité supprimée." : "Opportunity deleted.")}><Trash2 aria-hidden className="size-3.5" /><span className="sr-only">{ar ? `حذف ${title.text}` : fr ? `Supprimer ${title.text}` : `Delete ${title.text}`}</span></button>}
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      {editing && (editing === "new" || current) && <Editor key={editing} initial={current} onClose={() => setEditing(null)} onSaved={(text) => { say(text); res.reload(); setEditing(null); }} />}
    </>
  );
}

const EMPTY: Partial<Opportunity> = { kind: "call_for_projects", title_fr: "", title_en: "", organiser: "", rolling: false, geographies: [], themes: [], languages: ["fr"] };

function Editor({ initial, onClose, onSaved }: { initial?: Opportunity; onClose: () => void; onSaved: (text: string) => void }) {
  const { t, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const [o, setO] = useState<Partial<Opportunity>>(initial ?? EMPTY);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Opportunity>) => setO({ ...o, ...patch });
  const toggle = (key: "themes" | "languages" | "geographies", v: string) => set({ [key]: (o[key] ?? []).includes(v) ? (o[key] ?? []).filter((x) => x !== v) : [...(o[key] ?? []), v] });
  const chip = (on: boolean) => `rounded-full border px-2.5 py-1 text-caption ${on ? "border-canopy bg-canopy text-ivory" : "border-line-strong/60 bg-surface-elevated"}`;

  async function save() {
    if (!o.title_fr?.trim() && !o.title_en?.trim()) return setErr(ar ? "أدخل عنوانًا واحدًا على الأقل." : fr ? "Indiquez au moins un titre." : "Enter at least one title.");
    if (o.official_url && !/^https:\/\//.test(o.official_url)) return setErr(ar ? "يجب أن تبدأ الصفحة الرسمية بـ https://" : fr ? "La page officielle doit commencer par https://" : "The official page must start with https://");
    if (o.source_checked_on && o.source_checked_on > todayIso()) return setErr(ar ? "لا يمكن أن يكون تاريخ التحقق في المستقبل." : fr ? "La date de vérification ne peut pas être dans le futur." : "The check date cannot be in the future.");
    setBusy(true); setErr(null);
    try {
      await innovationApi.saveOpportunity({ ...o, slug: slugify(o.slug?.trim() || o.title_fr || o.title_en || ""), title_fr: o.title_fr?.trim() ?? "", title_en: o.title_en?.trim() ?? "", title_ar: o.title_ar?.trim() || null,
        organiser: o.organiser?.trim() ?? "", summary_fr: o.summary_fr?.trim() || null, summary_en: o.summary_en?.trim() || null, summary_ar: o.summary_ar?.trim() || null,
        eligibility_fr: o.eligibility_fr?.trim() || null, eligibility_en: o.eligibility_en?.trim() || null, eligibility_ar: o.eligibility_ar?.trim() || null, official_url: o.official_url?.trim() || null,
        deadline: o.rolling ? null : o.deadline || null, source_checked_on: o.source_checked_on || null });
      onSaved(ar ? "حُفظت الفرصة." : fr ? "Opportunité enregistrée." : "Opportunity saved.");
    } catch (e) { setErr(errMsg(e, lang)); } finally { setBusy(false); }
  }

  const pair = (label: string, kFr: keyof Opportunity, kEn: keyof Opportunity, rows = 1, max?: number) => {
    const kAr = String(kFr).replace(/_fr$/, "_ar") as keyof Opportunity;
    return (
    <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="mb-1 text-small font-medium">{label}</legend>
      {([["FR", kFr, "fr"], ["EN", kEn, "en"], ["AR", kAr, "ar"]] as const).map(([tag, k, l]) => (
        <label key={tag} className={"block text-caption font-medium text-ink-secondary" + (l === "ar" ? " sm:col-span-2" : "")}>{label} ({tag}{l === "ar" && <>, {ar ? "اختياري" : fr ? "facultatif" : "optional"}</>})
          {rows === 1
            ? <input lang={l} dir={l === "ar" ? "rtl" : undefined} maxLength={max} className={inputCls} value={(o[k] as string) ?? ""} onChange={(e) => set({ [k]: e.target.value })} />
            : <textarea lang={l} dir={l === "ar" ? "rtl" : undefined} rows={rows} maxLength={max} className={inputCls} value={(o[k] as string) ?? ""} onChange={(e) => set({ [k]: e.target.value })} />}
        </label>))}
    </fieldset>
    );
  };

  return (
    <Drawer title={initial ? (ar ? "تعديل الفرصة" : fr ? "Modifier l'opportunité" : "Edit opportunity") : (ar ? "فرصة جديدة" : fr ? "Nouvelle opportunité" : "New opportunity")} onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>{ar ? "إغلاق" : fr ? "Fermer" : "Close"}</Button><Button onClick={save} disabled={busy} aria-busy={busy}>{busy ? (ar ? "جارٍ الحفظ…" : fr ? "Enregistrement…" : "Saving…") : (ar ? "حفظ الفرصة" : fr ? "Enregistrer l'opportunité" : "Save opportunity")}</Button></>}>
      {err && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{err}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-small font-medium">{ar ? "النوع" : fr ? "Type" : "Type"}<select className={inputCls} value={o.kind} onChange={(e) => set({ kind: e.target.value as OpportunityKind })}>{Object.keys(OPP_KIND).map((k) => <option key={k} value={k}>{labelOf(OPP_KIND, k, lang)}</option>)}</select></label>
        <label className="block text-small font-medium">{ar ? "الجهة المقدِّمة" : fr ? "Organisme qui offre l'opportunité" : "Offering organisation"}<input maxLength={200} className={inputCls} value={o.organiser ?? ""} onChange={(e) => set({ organiser: e.target.value })} /></label>
      </div>
      {pair(ar ? "العنوان" : fr ? "Titre" : "Title", "title_fr", "title_en", 1, 200)}
      <label className="block text-small font-medium">{ar ? "معرّف الرابط" : fr ? "Identifiant d'URL" : "URL slug"}<input className={inputCls + " font-mono"} value={o.slug ?? ""} placeholder={slugify(o.title_fr || o.title_en || "") || (ar ? "يُولَّد من العنوان" : fr ? "généré depuis le titre" : "generated from title")} onChange={(e) => set({ slug: e.target.value })} /></label>
      {pair(ar ? "الملخص" : fr ? "Résumé" : "Summary", "summary_fr", "summary_en", 3, 600)}
      {pair(ar ? "شروط الأهلية" : fr ? "Éligibilité" : "Eligibility", "eligibility_fr", "eligibility_en", 5, 4000)}
      <label className="block text-small font-medium">{ar ? "الصفحة الرسمية (https)" : fr ? "Page officielle (https)" : "Official page (https)"}<input type="url" className={inputCls} placeholder="https://" value={o.official_url ?? ""} onChange={(e) => set({ official_url: e.target.value })} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-small font-medium">{ar ? "آخر أجل" : fr ? "Date limite" : "Deadline"}<input type="date" className={inputCls} disabled={o.rolling} value={o.deadline ?? ""} onChange={(e) => set({ deadline: e.target.value || null })} /></label>
        <label className="flex items-center gap-2 self-end pb-2 text-small"><input type="checkbox" className="accent-canopy" checked={!!o.rolling} onChange={(e) => set({ rolling: e.target.checked, deadline: e.target.checked ? null : o.deadline })} />{ar ? "ترشيحات مفتوحة باستمرار (بلا آخر أجل)" : fr ? "Candidatures continues (pas de date limite)" : "Rolling applications (no deadline)"}</label>
      </div>
      <fieldset><legend className="mb-2 text-small font-medium">{ar ? "المناطق" : fr ? "Zones géographiques" : "Regions"}</legend>
        <div className="flex flex-wrap gap-1.5">{Object.keys(GEO).map((k) => <button key={k} type="button" aria-pressed={(o.geographies ?? []).includes(k)} className={chip((o.geographies ?? []).includes(k))} onClick={() => toggle("geographies", k)}>{labelOf(GEO, k, lang)}</button>)}</div></fieldset>
      <fieldset><legend className="mb-2 text-small font-medium">{ar ? "المواضيع" : fr ? "Thèmes" : "Themes"}</legend>
        <div className="flex flex-wrap gap-1.5">{Object.keys(THEMES).map((k) => <button key={k} type="button" aria-pressed={(o.themes ?? []).includes(k)} className={chip((o.themes ?? []).includes(k))} onClick={() => toggle("themes", k)}>{t(THEMES[k])}</button>)}</div></fieldset>
      <fieldset><legend className="mb-2 text-small font-medium">{ar ? "لغة الترشّح (اللغات)" : fr ? "Langue(s) de candidature" : "Application language(s)"}</legend>
        <div className="flex flex-wrap gap-1.5">{Object.keys(LANG_NAME).map((k) => <button key={k} type="button" aria-pressed={(o.languages ?? []).includes(k)} className={chip((o.languages ?? []).includes(k))} onClick={() => toggle("languages", k)}>{labelOf(LANG_NAME, k, lang)}</button>)}</div></fieldset>
      <fieldset className="rounded-md border border-canopy/30 bg-ivory p-4">
        <legend className="px-1 text-small font-medium">{ar ? "التحقق من المصدر" : fr ? "Vérification de la source" : "Source check"}</legend>
        <p className="mb-3 text-caption text-ink-secondary">{ar ? "قبل النشر، افتح الصفحة الرسمية وتأكّد من الجهة المنظِّمة وآخر أجل والشروط. يجب ألا يتجاوز عمر التحقق 90 يومًا." : fr ? "Avant publication, ouvrez la page officielle et confirmez l'organisme, la date limite et les conditions. La vérification doit dater de moins de 90 jours." : "Before publishing, open the official page and confirm the organiser, deadline and conditions. The check must be less than 90 days old."}</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-small font-medium">{ar ? "تم التحقق من الصفحة الرسمية في" : fr ? "Page officielle vérifiée le" : "Official page checked on"}<input type="date" max={todayIso()} className={inputCls} value={o.source_checked_on ?? ""} onChange={(e) => set({ source_checked_on: e.target.value || null })} /></label>
          <Button variant="secondary" size="sm" onClick={() => set({ source_checked_on: todayIso() })}>{ar ? "تم التحقق اليوم" : fr ? "Vérifiée aujourd'hui" : "Checked today"}</Button>
        </div>
      </fieldset>
    </Drawer>
  );
}
