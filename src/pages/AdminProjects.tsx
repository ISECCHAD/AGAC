import type { Locale } from "@/i18n/locale";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { GEO, THEMES, labelOf } from "@/content/library";
import { CONTENT_AVAILABLE, slugify, useAsync, type EditorialStatus } from "@/lib/content";
import { projectsApi, type ClimateProject, type ProjectStage, type ProjectVerification } from "@/lib/innovation";
import { pick } from "@/lib/learning";
import { useAuth } from "@/lib/auth";
import { RequireAuth } from "@/components/auth";
import { Button, EmptyState, Section, Tag, btn } from "@/components/ui";
import { Drawer, RoleNotice, ServerOnly, StatusBadge, WorkflowActions, errMsg, inputCls } from "@/components/editorial";
import { STAGE, VERIFICATION } from "@/components/SolutionsTracker";
import { Seo } from "@/components/layout/Seo";
import { ListSkeleton, LoadError } from "./News";

const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const tx = (lang: Locale, fr: string, en: string, ar: string) => (lang === "ar" ? ar : lang === "fr" ? fr : en);
const hasText = (...v: (string | null | undefined)[]) => v.some((x) => !!x?.trim());

/** Mirrors the database publish guard (0013) so the reason is visible before the server refuses. */
export function projectBlockers(p: Partial<ClimateProject>, lang: Locale): string[] {
  const out: string[] = [];
  if (!p.title_fr?.trim() || !p.title_en?.trim()) out.push(tx(lang, "titres FR et EN", "FR and EN titles", "العناوين بالفرنسية والإنجليزية"));
  if (!p.summary_fr?.trim() || !p.summary_en?.trim()) out.push(tx(lang, "résumés FR et EN", "FR and EN summaries", "الملخصات بالفرنسية والإنجليزية"));
  if (!p.team_name?.trim()) out.push(tx(lang, "équipe ou organisation", "team or organisation", "الفريق أو المنظمة"));
  if (!p.country?.trim()) out.push(tx(lang, "pays ou région", "country or region", "البلد أو المنطقة"));
  if (!p.themes?.length) out.push(tx(lang, "thème", "theme", "الموضوع"));
  if (p.stage === "completed" && !p.ended_on) out.push(tx(lang, "date de fin", "end date", "تاريخ الانتهاء"));
  if (p.stage === "proposed" && p.ended_on) out.push(tx(lang, "pas de date de fin pour un projet proposé", "no end date for a proposed project", "لا تاريخ انتهاء لمشروع مقترح"));
  if (!p.consent_on) out.push(tx(lang, "accord de l'équipe", "team's agreement", "موافقة الفريق"));
  if (p.verification === "independently_verified") {
    if (!p.verified_by?.trim() || !p.verified_on || !p.evidence_url) out.push(tx(lang, "organisme vérificateur, date et preuve", "verifier, date and evidence", "الجهة المتحقِّقة والتاريخ والدليل"));
    if (p.stage === "proposed") out.push(tx(lang, "un projet proposé n'a pas de résultats à vérifier", "a proposed project has no results to verify", "لا نتائج لمشروع مقترح"));
  } else if (hasText(p.verified_results_fr, p.verified_results_en, p.verified_results_ar)) {
    out.push(tx(lang, "résultats sans vérification indépendante", "results without independent verification", "نتائج دون تحقق مستقل"));
  }
  return out;
}

export default function AdminProjects() {
  const { lang } = useLocale();
  if (!CONTENT_AVAILABLE) return <ServerOnly title={tx(lang, "Gestion du Solutions Lab", "Solutions Lab management", "إدارة مختبر الحلول")} />;
  return <RequireAuth need="staff"><Inner /></RequireAuth>;
}

function Inner() {
  const { lang } = useLocale();
  const auth = useAuth();
  const res = useAsync(() => projectsApi.staffProjects(), []);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const say = (m: string) => { setFlash(m); setTimeout(() => setFlash(null), 6000); };
  const guard = async (fn: () => Promise<void>, okText: string) => { try { await fn(); say(okText); res.reload(); } catch (e) { say(errMsg(e, lang)); } };
  const rows = res.data ?? [];
  const current = editing && editing !== "new" ? rows.find((p) => p.id === editing) : undefined;
  const title = tx(lang, "Projets du Climate Solutions Lab", "Climate Solutions Lab projects", "مشاريع مختبر الحلول المناخية");

  return (
    <>
      <Seo title={title} noindex />
      <Section className="!pt-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow">CMS · Youth Climate Solutions Tracker</p><h1 className="text-h1">{title}</h1></div>
          <Button onClick={() => setEditing("new")}><Plus aria-hidden className="size-4" />{tx(lang, "Nouveau projet", "New project", "مشروع جديد")}</Button>
        </div>
        <RoleNotice isAdmin={auth.isAdmin} />
        <p className="mt-3 max-w-3xl text-small text-ink-secondary">{tx(lang,
          "N'enregistrez que des projets réels, avec l'accord de leur équipe et sans coordonnées personnelles. Les résultats attendus restent des objectifs. Un résultat n'est publié qu'avec le nom de l'organisme indépendant qui l'a vérifié, la date et un document public.",
          "Record only real projects, with their team's agreement and without personal contact details. Expected outcomes remain aims. A result is published only with the name of the independent organisation that verified it, the date and a public document.",
          "سجّل مشاريع حقيقية فقط، بموافقة فرقها ودون بيانات اتصال شخصية. تبقى النتائج المتوقعة أهدافًا. ولا تُنشر نتيجة إلا مع اسم الجهة المستقلة التي تحقّقت منها والتاريخ ووثيقة منشورة.")}</p>
        <div role="status" aria-live="polite" className="min-h-[1.5rem] text-small font-medium text-forest">{flash}</div>
        {res.status === "loading" && <ListSkeleton />}
        {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
        {res.status === "ready" && rows.length === 0 && <EmptyState title={tx(lang, "Aucun projet", "No projects yet", "لا توجد مشاريع بعد")}>{tx(lang, "Ajoutez un projet après avoir obtenu l'accord de son équipe.", "Add a project once its team has agreed.", "أضف مشروعًا بعد الحصول على موافقة فريقه.")}</EmptyState>}
        {res.status === "ready" && rows.length > 0 && (
          <div className="relative overflow-x-auto rounded-lg border hairline bg-surface-elevated">
            <table className="w-full min-w-[820px] text-start text-small">
              <caption className="sr-only">{title}</caption>
              <thead className="border-b hairline bg-ivory text-caption uppercase tracking-wide text-ink-secondary">
                <tr><th scope="col" className="p-3">{tx(lang, "Projet", "Project", "المشروع")}</th><th scope="col" className="p-3">{tx(lang, "Statut", "Status", "الحالة")}</th><th scope="col" className="p-3">{tx(lang, "Contrôles", "Checks", "عمليات التحقق")}</th><th scope="col" className="p-3 text-end">{tx(lang, "Actions", "Actions", "إجراءات")}</th></tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const missing = projectBlockers(p, lang);
                  const t = pick(p, lang);
                  return (
                    <tr key={p.id} className="border-b hairline align-top last:border-0">
                      <th scope="row" className="p-3 text-start font-medium"><span lang={t.lang}>{t.text || tx(lang, "(sans titre)", "(untitled)", "(بلا عنوان)")}</span>
                        <span className="block text-caption font-normal text-ink-secondary">{p.team_name || tx(lang, "Équipe non renseignée", "Team not given", "الفريق غير محدد")}</span>
                        <span className="mt-1 flex flex-wrap gap-1 font-normal"><Tag>{STAGE[p.stage][lang]}</Tag><Tag>{VERIFICATION[p.verification][lang]}</Tag></span></th>
                      <td className="p-3"><StatusBadge s={p.status} /></td>
                      <td className="p-3 text-caption">{missing.length ? <span className="text-status-error">✕ {tx(lang, "Manque : ", "Missing: ", "ناقص: ")}{missing.join(", ")}</span> : <span className="text-forest">✓ {tx(lang, "Prêt à publier", "Ready to publish", "جاهز للنشر")}</span>}</td>
                      <td className="p-3"><div className="flex flex-wrap justify-end gap-1.5">
                        <button type="button" className={btn("ghost", "sm")} onClick={() => setEditing(p.id)}><Pencil aria-hidden className="size-3.5" />{tx(lang, "Modifier", "Edit", "تعديل")}</button>
                        <WorkflowActions status={p.status} isAdmin={auth.isAdmin} blocked={missing.length ? tx(lang, "Projet incomplet", "Incomplete project", "مشروع غير مكتمل") : null}
                          onStatus={(s: EditorialStatus) => guard(() => projectsApi.setStatus(p.id, s), `${t.text} → ${s}`)} />
                        {auth.isAdmin && <button type="button" className={btn("ghost", "sm")} onClick={() => confirm(tx(lang, "Supprimer définitivement ce projet ?", "Permanently delete this project?", "حذف هذا المشروع نهائيًا؟")) && guard(() => projectsApi.remove(p.id), tx(lang, "Projet supprimé.", "Project deleted.", "حُذف المشروع."))}><Trash2 aria-hidden className="size-3.5" /><span className="sr-only">{tx(lang, `Supprimer ${t.text}`, `Delete ${t.text}`, `حذف ${t.text}`)}</span></button>}
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      {editing && (editing === "new" || current) && <Editor key={editing} initial={current} onClose={() => setEditing(null)} onSaved={(m) => { say(m); res.reload(); setEditing(null); }} />}
    </>
  );
}

const EMPTY: Partial<ClimateProject> = { title_fr: "", title_en: "", team_name: "", country: "TD", themes: [], stage: "proposed", verification: "self_reported" };
const trimOrNull = (v?: string | null) => v?.trim() || null;

function Editor({ initial, onClose, onSaved }: { initial?: ClimateProject; onClose: () => void; onSaved: (text: string) => void }) {
  const { t, lang } = useLocale();
  const [p, setP] = useState<Partial<ClimateProject>>(initial ?? EMPTY);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<ClimateProject>) => setP({ ...p, ...patch });
  const chip = (on: boolean) => `rounded-full border px-2.5 py-1 text-caption ${on ? "border-canopy bg-canopy text-ivory" : "border-line-strong/60 bg-surface-elevated"}`;
  const verified = p.verification === "independently_verified";

  async function save() {
    if (!p.title_fr?.trim() && !p.title_en?.trim()) return setErr(tx(lang, "Indiquez au moins un titre.", "Enter at least one title.", "أدخل عنوانًا واحدًا على الأقل."));
    for (const u of [p.project_url, p.evidence_url]) if (u && !/^https:\/\//.test(u.trim())) return setErr(tx(lang, "Les liens doivent commencer par https://", "Links must start with https://", "يجب أن تبدأ الروابط بـ https://"));
    if (p.started_on && p.ended_on && p.ended_on < p.started_on) return setErr(tx(lang, "La date de fin précède la date de début.", "The end date is before the start date.", "تاريخ الانتهاء يسبق تاريخ البداية."));
    if ((p.verified_on && p.verified_on > todayIso()) || (p.consent_on && p.consent_on > todayIso())) return setErr(tx(lang, "Une date d'accord ou de vérification ne peut pas être dans le futur.", "An agreement or verification date cannot be in the future.", "لا يمكن أن يكون تاريخ الموافقة أو التحقق في المستقبل."));
    setBusy(true); setErr(null);
    try {
      await projectsApi.save({ ...p, slug: slugify(p.slug?.trim() || p.title_fr || p.title_en || ""), title_fr: p.title_fr?.trim() ?? "", title_en: p.title_en?.trim() ?? "", title_ar: trimOrNull(p.title_ar),
        team_name: p.team_name?.trim() ?? "", summary_fr: trimOrNull(p.summary_fr), summary_en: trimOrNull(p.summary_en), summary_ar: trimOrNull(p.summary_ar),
        expected_outcomes_fr: trimOrNull(p.expected_outcomes_fr), expected_outcomes_en: trimOrNull(p.expected_outcomes_en), expected_outcomes_ar: trimOrNull(p.expected_outcomes_ar),
        verified_results_fr: verified ? trimOrNull(p.verified_results_fr) : null, verified_results_en: verified ? trimOrNull(p.verified_results_en) : null, verified_results_ar: verified ? trimOrNull(p.verified_results_ar) : null,
        verified_by: verified ? trimOrNull(p.verified_by) : null, verified_on: verified ? p.verified_on || null : null, evidence_url: verified ? trimOrNull(p.evidence_url) : null,
        project_url: trimOrNull(p.project_url), location: trimOrNull(p.location), country: trimOrNull(p.country),
        started_on: p.started_on || null, ended_on: p.ended_on || null, consent_on: p.consent_on || null });
      onSaved(tx(lang, "Projet enregistré.", "Project saved.", "حُفظ المشروع."));
    } catch (e) { setErr(errMsg(e, lang)); } finally { setBusy(false); }
  }

  const pair = (label: string, base: "title" | "summary" | "expected_outcomes" | "verified_results", rows = 1, max?: number) => (
    <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="mb-1 text-small font-medium">{label}</legend>
      {([["FR", "fr"], ["EN", "en"], ["AR", "ar"]] as const).map(([tag, l]) => {
        const k = `${base}_${l}` as keyof ClimateProject;
        return (
          <label key={tag} className={"block text-caption font-medium text-ink-secondary" + (l === "ar" ? " sm:col-span-2" : "")}>{label} ({tag}{l === "ar" && <>, {tx(lang, "facultatif", "optional", "اختياري")}</>})
            {rows === 1
              ? <input lang={l} dir={l === "ar" ? "rtl" : undefined} maxLength={max} className={inputCls} value={(p[k] as string) ?? ""} onChange={(e) => set({ [k]: e.target.value })} />
              : <textarea lang={l} dir={l === "ar" ? "rtl" : undefined} rows={rows} maxLength={max} className={inputCls} value={(p[k] as string) ?? ""} onChange={(e) => set({ [k]: e.target.value })} />}
          </label>
        );
      })}
    </fieldset>
  );

  return (
    <Drawer title={initial ? tx(lang, "Modifier le projet", "Edit project", "تعديل المشروع") : tx(lang, "Nouveau projet", "New project", "مشروع جديد")} onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>{tx(lang, "Fermer", "Close", "إغلاق")}</Button><Button onClick={save} disabled={busy} aria-busy={busy}>{busy ? tx(lang, "Enregistrement…", "Saving…", "جارٍ الحفظ…") : tx(lang, "Enregistrer le projet", "Save project", "حفظ المشروع")}</Button></>}>
      {err && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{err}</div>}
      {pair(tx(lang, "Titre", "Title", "العنوان"), "title", 1, 200)}
      <label className="block text-small font-medium">{tx(lang, "Identifiant d'URL", "URL slug", "معرّف الرابط")}<input className={inputCls + " font-mono"} value={p.slug ?? ""} placeholder={slugify(p.title_fr || p.title_en || "") || tx(lang, "généré à partir du titre", "generated from the title", "يُولَّد من العنوان")} onChange={(e) => set({ slug: e.target.value })} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-small font-medium">{tx(lang, "Équipe ou organisation porteuse", "Lead team or organisation", "الفريق أو المنظمة الحاملة")}<input maxLength={200} className={inputCls} value={p.team_name ?? ""} onChange={(e) => set({ team_name: e.target.value })} /></label>
        <label className="block text-small font-medium">{tx(lang, "Page publique de l'équipe (https, facultatif)", "Team's public page (https, optional)", "الصفحة العامة للفريق (https، اختياري)")}<input type="url" className={inputCls} placeholder="https://" value={p.project_url ?? ""} onChange={(e) => set({ project_url: e.target.value })} /></label>
        <label className="block text-small font-medium">{tx(lang, "Pays ou région", "Country or region", "البلد أو المنطقة")}<select className={inputCls} value={p.country ?? ""} onChange={(e) => set({ country: e.target.value })}><option value="">—</option>{Object.keys(GEO).map((k) => <option key={k} value={k}>{labelOf(GEO, k, lang)}</option>)}</select></label>
        <label className="block text-small font-medium">{tx(lang, "Localité ou province", "Town or province", "البلدة أو الإقليم")}<input maxLength={120} className={inputCls} value={p.location ?? ""} onChange={(e) => set({ location: e.target.value })} /></label>
      </div>
      {pair(tx(lang, "Résumé", "Summary", "الملخص"), "summary", 3, 800)}
      <fieldset><legend className="mb-2 text-small font-medium">{tx(lang, "Thèmes", "Themes", "المواضيع")}</legend>
        <div className="flex flex-wrap gap-1.5">{Object.keys(THEMES).map((k) => { const on = (p.themes ?? []).includes(k); return <button key={k} type="button" aria-pressed={on} className={chip(on)} onClick={() => set({ themes: on ? (p.themes ?? []).filter((x) => x !== k) : [...(p.themes ?? []), k] })}>{t(THEMES[k])}</button>; })}</div></fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-small font-medium">{tx(lang, "Étape", "Stage", "المرحلة")}<select className={inputCls} value={p.stage} onChange={(e) => set({ stage: e.target.value as ProjectStage })}>{(Object.keys(STAGE) as ProjectStage[]).map((k) => <option key={k} value={k}>{STAGE[k][lang]}</option>)}</select></label>
        <label className="block text-small font-medium">{tx(lang, "Début", "Start", "البداية")}<input type="date" className={inputCls} value={p.started_on ?? ""} onChange={(e) => set({ started_on: e.target.value || null })} /></label>
        <label className="block text-small font-medium">{tx(lang, "Fin", "End", "النهاية")}<input type="date" className={inputCls} value={p.ended_on ?? ""} onChange={(e) => set({ ended_on: e.target.value || null })} /></label>
      </div>
      {pair(tx(lang, "Résultats attendus (objectifs)", "Expected outcomes (aims)", "النتائج المتوقعة (أهداف)"), "expected_outcomes", 3, 2000)}
      <fieldset className="rounded-md border border-canopy/30 bg-ivory p-4">
        <legend className="px-1 text-small font-medium">{tx(lang, "Vérification des résultats", "Results verification", "التحقق من النتائج")}</legend>
        <label className="block text-small font-medium">{tx(lang, "Nature des résultats", "Nature of results", "طبيعة النتائج")}<select className={inputCls} value={p.verification} onChange={(e) => set({ verification: e.target.value as ProjectVerification })}>{(Object.keys(VERIFICATION) as ProjectVerification[]).map((k) => <option key={k} value={k}>{VERIFICATION[k][lang]}</option>)}</select></label>
        {verified ? (
          <div className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-small font-medium">{tx(lang, "Organisme indépendant", "Independent organisation", "الجهة المستقلة")}<input maxLength={200} className={inputCls} value={p.verified_by ?? ""} onChange={(e) => set({ verified_by: e.target.value })} /></label>
              <label className="block text-small font-medium">{tx(lang, "Vérifié le", "Verified on", "تاريخ التحقق")}<input type="date" max={todayIso()} className={inputCls} value={p.verified_on ?? ""} onChange={(e) => set({ verified_on: e.target.value || null })} /></label>
            </div>
            <label className="block text-small font-medium">{tx(lang, "Document de preuve public (https)", "Public evidence document (https)", "وثيقة الدليل المنشورة (https)")}<input type="url" className={inputCls} placeholder="https://" value={p.evidence_url ?? ""} onChange={(e) => set({ evidence_url: e.target.value })} /></label>
            {pair(tx(lang, "Résultats vérifiés", "Verified results", "النتائج المُتحقَّق منها"), "verified_results", 3, 2000)}
          </div>
        ) : <p className="mt-2 text-caption text-ink-secondary">{tx(lang, "Sans vérification indépendante, aucun résultat n'est publié : seuls les résultats attendus apparaissent, présentés comme des objectifs.", "Without independent verification no result is published: only expected outcomes appear, shown as aims.", "دون تحقق مستقل لا تُنشر أي نتيجة: تظهر النتائج المتوقعة فقط بوصفها أهدافًا.")}</p>}
      </fieldset>
      <fieldset className="rounded-md border border-canopy/30 bg-ivory p-4">
        <legend className="px-1 text-small font-medium">{tx(lang, "Accord de l'équipe", "Team's agreement", "موافقة الفريق")}</legend>
        <p className="mb-3 text-caption text-ink-secondary">{tx(lang, "Conservez la trace écrite de l'accord de l'équipe pour cette fiche publique. Ne saisissez aucune coordonnée personnelle.", "Keep a written record of the team's agreement to this public entry. Do not enter any personal contact details.", "احتفظ بسجل مكتوب لموافقة الفريق على هذه البطاقة العامة. لا تُدخل أي بيانات اتصال شخصية.")}</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-small font-medium">{tx(lang, "Accord reçu le", "Agreement received on", "تاريخ استلام الموافقة")}<input type="date" max={todayIso()} className={inputCls} value={p.consent_on ?? ""} onChange={(e) => set({ consent_on: e.target.value || null })} /></label>
          <Button variant="secondary" size="sm" onClick={() => set({ consent_on: todayIso() })}>{tx(lang, "Reçu aujourd'hui", "Received today", "استُلمت اليوم")}</Button>
        </div>
      </fieldset>
    </Drawer>
  );
}
