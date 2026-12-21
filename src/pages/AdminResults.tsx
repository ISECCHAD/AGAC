import type { Locale } from "@/i18n/locale";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { field } from "@/i18n/field";
import { useLocale } from "@/i18n/LocaleContext";
import { CONTENT_AVAILABLE, useAsync, type EditorialStatus } from "@/lib/content";
import { resultsApi, todayIso, type Frequency, type ResultsIndicator, type ResultsLevel, type ValueStatus } from "@/lib/results";
import { useAuth } from "@/lib/auth";
import { RequireAuth } from "@/components/auth";
import { Button, EmptyState, Section, Tag, btn } from "@/components/ui";
import { Drawer, RoleNotice, ServerOnly, StatusBadge, WorkflowActions, errMsg, inputCls } from "@/components/editorial";
import { FREQUENCY, LEVEL_ONE } from "@/components/ResultsFramework";
import { Seo } from "@/components/layout/Seo";
import { ListSkeleton, LoadError } from "./News";

const tx = (lang: Locale, fr: string, en: string, ar: string) => (lang === "ar" ? ar : lang === "fr" ? fr : en);
const both = (a?: string | null, b?: string | null) => !!a?.trim() && !!b?.trim();

/** Mirrors the database publish guard (0014) so the reason is visible before the server refuses. */
export function indicatorBlockers(i: Partial<ResultsIndicator>, lang: Locale, today = todayIso()): string[] {
  const out: string[] = [];
  if (!both(i.name_fr, i.name_en)) out.push(tx(lang, "noms FR et EN", "FR and EN names", "الأسماء بالفرنسية والإنجليزية"));
  if (!both(i.definition_fr, i.definition_en)) out.push(tx(lang, "définitions FR et EN", "FR and EN definitions", "التعريفات بالفرنسية والإنجليزية"));
  if (!both(i.unit_fr, i.unit_en)) out.push(tx(lang, "unité FR et EN", "FR and EN unit", "الوحدة بالفرنسية والإنجليزية"));
  if (!both(i.method_fr, i.method_en)) out.push(tx(lang, "calcul et vérification FR et EN", "FR and EN calculation and verification", "الحساب والتحقق بالفرنسية والإنجليزية"));
  if (!i.owner?.trim()) out.push(tx(lang, "équipe responsable", "responsible team", "الفريق المسؤول"));
  if (i.baseline_value != null && (i.baseline_year == null || !i.baseline_source?.trim())) out.push(tx(lang, "année et source de la base de référence", "baseline year and source", "سنة خط الأساس ومصدره"));
  if (i.target_value != null && (i.target_year == null || !i.target_validated_by?.trim() || !i.target_validated_on || i.target_validated_on > today))
    out.push(tx(lang, "année de la cible et sa validation (instance et date)", "target year and its validation (body and date)", "سنة الهدف والمصادقة عليه (الجهة والتاريخ)"));
  if (i.latest_value != null) {
    if (!i.value_period_end || i.value_period_end > today || !i.value_status || !i.value_source?.trim()) out.push(tx(lang, "période achevée, statut et source de la valeur", "completed period, status and source of the value", "فترة منتهية وحالة القيمة ومصدرها"));
    if (i.level !== "output" && i.value_status !== "verified") out.push(tx(lang, "un effet ou un impact doit être vérifié", "an outcome or impact must be verified", "يجب التحقق من النتيجة المباشرة أو الأثر"));
  }
  if (i.value_status === "verified" && (!i.verified_by?.trim() || !i.verified_on || i.verified_on > today || !i.evidence_url))
    out.push(tx(lang, "organisme vérificateur, date et preuve", "verifier, date and evidence", "الجهة المتحقِّقة والتاريخ والدليل"));
  return out;
}

export default function AdminResults() {
  const { lang } = useLocale();
  if (!CONTENT_AVAILABLE) return <ServerOnly title={tx(lang, "Gestion du cadre de résultats", "Results framework management", "إدارة إطار النتائج")} />;
  return <RequireAuth need="staff"><Inner /></RequireAuth>;
}

function Inner() {
  const { t, lang } = useLocale();
  const auth = useAuth();
  const res = useAsync(() => resultsApi.staffIndicators(), []);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const say = (m: string) => { setFlash(m); setTimeout(() => setFlash(null), 6000); };
  const guard = async (fn: () => Promise<void>, okText: string) => { try { await fn(); say(okText); res.reload(); } catch (e) { say(errMsg(e, lang)); } };
  const rows = res.data ?? [];
  const current = editing && editing !== "new" ? rows.find((i) => i.id === editing) : undefined;
  const title = tx(lang, "Indicateurs du cadre de résultats", "Results framework indicators", "مؤشرات إطار النتائج");

  return (
    <>
      <Seo title={title} noindex />
      <Section className="!pt-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow">CMS · {tx(lang, "Suivi et évaluation", "Monitoring and evaluation", "المتابعة والتقييم")}</p><h1 className="text-h1">{title}</h1></div>
          <Button onClick={() => setEditing("new")}><Plus aria-hidden className="size-4" />{tx(lang, "Nouvel indicateur", "New indicator", "مؤشر جديد")}</Button>
        </div>
        <RoleNotice isAdmin={auth.isAdmin} />
        <p className="mt-3 max-w-3xl text-small text-ink-secondary">{tx(lang,
          "N'enregistrez que des indicateurs retenus par ISEC CHAD. Une cible n'est publiée qu'avec l'instance qui l'a validée et la date. Un effet ou un impact n'est publié qu'avec une vérification indépendante. Indiquez une équipe ou une fonction responsable, jamais les coordonnées d'une personne.",
          "Record only indicators adopted by ISEC CHAD. A target is published only with the body that validated it and the date. An outcome or impact is published only with independent verification. Give a responsible team or function, never a person's contact details.",
          "سجّل فقط المؤشرات التي اعتمدتها ISEC CHAD. لا يُنشر هدف إلا مع الجهة التي صادقت عليه والتاريخ. ولا تُنشر نتيجة مباشرة أو أثر إلا بعد تحقق مستقل. حدّد فريقًا أو وظيفة مسؤولة، وليس بيانات اتصال شخص.")}</p>
        <div role="status" aria-live="polite" className="min-h-[1.5rem] text-small font-medium text-forest">{flash}</div>
        {res.status === "loading" && <ListSkeleton />}
        {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
        {res.status === "ready" && rows.length === 0 && <EmptyState title={tx(lang, "Aucun indicateur", "No indicators yet", "لا توجد مؤشرات بعد")}>{tx(lang, "Ajoutez les indicateurs retenus par ISEC CHAD.", "Add the indicators adopted by ISEC CHAD.", "أضف المؤشرات التي اعتمدتها ISEC CHAD.")}</EmptyState>}
        {res.status === "ready" && rows.length > 0 && (
          <div className="relative overflow-x-auto rounded-lg border hairline bg-surface-elevated">
            <table className="w-full min-w-[820px] text-start text-small">
              <caption className="sr-only">{title}</caption>
              <thead className="border-b hairline bg-ivory text-caption uppercase tracking-wide text-ink-secondary">
                <tr><th scope="col" className="p-3">{tx(lang, "Indicateur", "Indicator", "المؤشر")}</th><th scope="col" className="p-3">{tx(lang, "Statut", "Status", "الحالة")}</th><th scope="col" className="p-3">{tx(lang, "Contrôles", "Checks", "عمليات التحقق")}</th><th scope="col" className="p-3 text-end">{tx(lang, "Actions", "Actions", "إجراءات")}</th></tr>
              </thead>
              <tbody>
                {rows.map((i) => {
                  const missing = indicatorBlockers(i, lang);
                  const n = field(i, "name", lang);
                  const label = `${i.code} ${n.text}`.trim();
                  return (
                    <tr key={i.id} className="border-b hairline align-top last:border-0">
                      <th scope="row" className="p-3 text-start font-medium"><span className="me-2 font-mono text-caption text-ink-secondary">{i.code}</span><span lang={n.lang}>{n.text || tx(lang, "(sans nom)", "(unnamed)", "(بلا اسم)")}</span>
                        <span className="mt-1 flex flex-wrap gap-1 font-normal"><Tag>{t(LEVEL_ONE[i.level])}</Tag></span></th>
                      <td className="p-3"><StatusBadge s={i.status} /></td>
                      <td className="p-3 text-caption">{missing.length ? <span className="text-status-error">✕ {tx(lang, "Manque : ", "Missing: ", "ناقص: ")}{missing.join(", ")}</span> : <span className="text-forest">✓ {tx(lang, "Prêt à publier", "Ready to publish", "جاهز للنشر")}</span>}</td>
                      <td className="p-3"><div className="flex flex-wrap justify-end gap-1.5">
                        <button type="button" className={btn("ghost", "sm")} onClick={() => setEditing(i.id)}><Pencil aria-hidden className="size-3.5" />{tx(lang, "Modifier", "Edit", "تعديل")}<span className="sr-only"> {label}</span></button>
                        <WorkflowActions status={i.status} isAdmin={auth.isAdmin} blocked={missing.length ? tx(lang, "Indicateur incomplet", "Incomplete indicator", "مؤشر غير مكتمل") : null}
                          onStatus={(s: EditorialStatus) => guard(() => resultsApi.setStatus(i.id, s), `${label} → ${s}`)} />
                        {auth.isAdmin && <button type="button" className={btn("ghost", "sm")} onClick={() => confirm(tx(lang, "Supprimer définitivement cet indicateur ?", "Permanently delete this indicator?", "حذف هذا المؤشر نهائيًا؟")) && guard(() => resultsApi.remove(i.id), tx(lang, "Indicateur supprimé.", "Indicator deleted.", "حُذف المؤشر."))}><Trash2 aria-hidden className="size-3.5" /><span className="sr-only">{tx(lang, `Supprimer ${label}`, `Delete ${label}`, `حذف ${label}`)}</span></button>}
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

const EMPTY: Partial<ResultsIndicator> = { code: "", level: "output", display_order: 0, name_fr: "", name_en: "" };
const trimOrNull = (v?: string | null) => v?.trim() || null;
const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));

function Editor({ initial, onClose, onSaved }: { initial?: ResultsIndicator; onClose: () => void; onSaved: (text: string) => void }) {
  const { t, lang } = useLocale();
  const [i, setI] = useState<Partial<ResultsIndicator>>(initial ?? EMPTY);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<ResultsIndicator>) => setI({ ...i, ...patch });
  const verified = i.value_status === "verified";
  const today = todayIso();

  async function save() {
    if (!/^[A-Za-z0-9]+([.-][A-Za-z0-9]+)*$/.test(i.code?.trim() ?? "")) return setErr(tx(lang, "Le code doit être court, sans espace (par exemple R1.2).", "The code must be short, without spaces (for example R1.2).", "يجب أن يكون الرمز قصيرًا ودون مسافات (مثل R1.2)."));
    if (!i.name_fr?.trim() && !i.name_en?.trim()) return setErr(tx(lang, "Indiquez au moins un nom.", "Enter at least one name.", "أدخل اسمًا واحدًا على الأقل."));
    if (i.owner?.includes("@")) return setErr(tx(lang, "Indiquez une équipe ou une fonction, pas une adresse e-mail.", "Give a team or a function, not an email address.", "حدّد فريقًا أو وظيفة، وليس عنوان بريد إلكتروني."));
    if (i.evidence_url && !/^https:\/\//.test(i.evidence_url.trim())) return setErr(tx(lang, "Les liens doivent commencer par https://", "Links must start with https://", "يجب أن تبدأ الروابط بـ https://"));
    for (const v of [i.baseline_value, i.target_value, i.latest_value]) if (v != null && Number.isNaN(v)) return setErr(tx(lang, "Les valeurs doivent être des nombres.", "Values must be numbers.", "يجب أن تكون القيم أرقامًا."));
    if ((i.target_validated_on && i.target_validated_on > today) || (i.verified_on && i.verified_on > today)) return setErr(tx(lang, "Une date de validation ou de vérification ne peut pas être dans le futur.", "A validation or verification date cannot be in the future.", "لا يمكن أن يكون تاريخ المصادقة أو التحقق في المستقبل."));
    if (i.value_period_start && i.value_period_end && i.value_period_end < i.value_period_start) return setErr(tx(lang, "La fin de la période précède son début.", "The period ends before it starts.", "تنتهي الفترة قبل أن تبدأ."));
    if (i.target_year && i.baseline_year && i.target_year < i.baseline_year) return setErr(tx(lang, "L'année de la cible précède celle de la base de référence.", "The target year is before the baseline year.", "سنة الهدف تسبق سنة خط الأساس."));
    setBusy(true); setErr(null);
    try {
      const txt = (k: keyof ResultsIndicator) => trimOrNull(i[k] as string | null);
      await resultsApi.save({ ...i, code: i.code!.trim(), name_fr: i.name_fr?.trim() ?? "", name_en: i.name_en?.trim() ?? "", name_ar: txt("name_ar"),
        definition_fr: txt("definition_fr"), definition_en: txt("definition_en"), definition_ar: txt("definition_ar"),
        unit_fr: txt("unit_fr"), unit_en: txt("unit_en"), unit_ar: txt("unit_ar"), method_fr: txt("method_fr"), method_en: txt("method_en"), method_ar: txt("method_ar"),
        data_source: txt("data_source"), owner: txt("owner"), baseline_source: txt("baseline_source"), target_validated_by: txt("target_validated_by"), value_source: txt("value_source"),
        frequency: i.frequency || null, value_status: i.value_status || null,
        verified_by: verified ? txt("verified_by") : null, verified_on: verified ? i.verified_on || null : null, evidence_url: verified ? txt("evidence_url") : null,
        target_validated_on: i.target_validated_on || null, value_period_start: i.value_period_start || null, value_period_end: i.value_period_end || null });
      onSaved(tx(lang, "Indicateur enregistré.", "Indicator saved.", "حُفظ المؤشر."));
    } catch (e) { setErr(errMsg(e, lang)); } finally { setBusy(false); }
  }

  const pair = (label: string, base: "name" | "definition" | "unit" | "method", rows = 1, max?: number) => (
    <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="mb-1 text-small font-medium">{label}</legend>
      {([["FR", "fr"], ["EN", "en"], ["AR", "ar"]] as const).map(([tag, l]) => {
        const k = `${base}_${l}` as keyof ResultsIndicator;
        return (
          <label key={tag} className={"block text-caption font-medium text-ink-secondary" + (l === "ar" ? " sm:col-span-2" : "")}>{label} ({tag}{l === "ar" && <>, {tx(lang, "facultatif", "optional", "اختياري")}</>})
            {rows === 1
              ? <input lang={l} dir={l === "ar" ? "rtl" : undefined} maxLength={max} className={inputCls} value={(i[k] as string) ?? ""} onChange={(e) => set({ [k]: e.target.value })} />
              : <textarea lang={l} dir={l === "ar" ? "rtl" : undefined} rows={rows} maxLength={max} className={inputCls} value={(i[k] as string) ?? ""} onChange={(e) => set({ [k]: e.target.value })} />}
          </label>
        );
      })}
    </fieldset>
  );
  const numInput = (label: string, k: "baseline_value" | "target_value" | "latest_value") => (
    <label className="block text-small font-medium">{label}<input inputMode="decimal" className={inputCls} value={i[k] == null || Number.isNaN(i[k]) ? "" : String(i[k])} onChange={(e) => set({ [k]: num(e.target.value) })} /></label>
  );
  const yearInput = (label: string, k: "baseline_year" | "target_year") => (
    <label className="block text-small font-medium">{label}<input type="number" min={2000} max={2100} className={inputCls} value={i[k] ?? ""} onChange={(e) => set({ [k]: e.target.value ? Number(e.target.value) : null })} /></label>
  );
  const textInput = (label: string, k: "data_source" | "owner" | "baseline_source" | "target_validated_by" | "value_source" | "verified_by", max = 300) => (
    <label className="block text-small font-medium">{label}<input maxLength={max} className={inputCls} value={(i[k] as string) ?? ""} onChange={(e) => set({ [k]: e.target.value })} /></label>
  );
  const dateInput = (label: string, k: "target_validated_on" | "value_period_start" | "value_period_end" | "verified_on", max?: string) => (
    <label className="block text-small font-medium">{label}<input type="date" max={max} className={inputCls} value={(i[k] as string) ?? ""} onChange={(e) => set({ [k]: e.target.value || null })} /></label>
  );
  const box = "rounded-md border border-canopy/30 bg-ivory p-4";

  return (
    <Drawer title={initial ? tx(lang, "Modifier l'indicateur", "Edit indicator", "تعديل المؤشر") : tx(lang, "Nouvel indicateur", "New indicator", "مؤشر جديد")} onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>{tx(lang, "Fermer", "Close", "إغلاق")}</Button><Button onClick={save} disabled={busy} aria-busy={busy}>{busy ? tx(lang, "Enregistrement…", "Saving…", "جارٍ الحفظ…") : tx(lang, "Enregistrer l'indicateur", "Save indicator", "حفظ المؤشر")}</Button></>}>
      {err && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{err}</div>}
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-small font-medium">{tx(lang, "Code", "Code", "الرمز")}<input maxLength={20} className={inputCls + " font-mono"} placeholder="R1.2" value={i.code ?? ""} onChange={(e) => set({ code: e.target.value })} /></label>
        <label className="block text-small font-medium">{tx(lang, "Niveau", "Level", "المستوى")}<select className={inputCls} value={i.level} onChange={(e) => set({ level: e.target.value as ResultsLevel })}>{(Object.keys(LEVEL_ONE) as ResultsLevel[]).map((k) => <option key={k} value={k}>{t(LEVEL_ONE[k])}</option>)}</select></label>
        <label className="block text-small font-medium">{tx(lang, "Ordre d'affichage", "Display order", "ترتيب العرض")}<input type="number" className={inputCls} value={i.display_order ?? 0} onChange={(e) => set({ display_order: Number(e.target.value) || 0 })} /></label>
      </div>
      {pair(tx(lang, "Nom", "Name", "الاسم"), "name", 1, 200)}
      {pair(tx(lang, "Définition", "Definition", "التعريف"), "definition", 3, 1200)}
      {pair(tx(lang, "Unité", "Unit", "الوحدة"), "unit", 1, 60)}
      {pair(tx(lang, "Calcul et moyens de vérification", "Calculation and means of verification", "الحساب ووسائل التحقق"), "method", 3, 1200)}
      <div className="grid gap-4 sm:grid-cols-2">
        {textInput(tx(lang, "Source des données", "Data source", "مصدر البيانات"), "data_source")}
        <label className="block text-small font-medium">{tx(lang, "Fréquence", "Frequency", "التواتر")}<select className={inputCls} value={i.frequency ?? ""} onChange={(e) => set({ frequency: (e.target.value || null) as Frequency | null })}><option value="">—</option>{(Object.keys(FREQUENCY) as Frequency[]).map((k) => <option key={k} value={k}>{t(FREQUENCY[k])}</option>)}</select></label>
        <div className="sm:col-span-2">{textInput(tx(lang, "Équipe ou fonction responsable", "Responsible team or function", "الفريق أو الوظيفة المسؤولة"), "owner", 200)}</div>
      </div>
      <fieldset className={box}>
        <legend className="px-1 text-small font-medium">{tx(lang, "Base de référence", "Baseline", "خط الأساس")}</legend>
        <div className="grid gap-3 sm:grid-cols-3">{numInput(tx(lang, "Valeur de base", "Baseline value", "قيمة خط الأساس"), "baseline_value")}{yearInput(tx(lang, "Année de base", "Baseline year", "سنة خط الأساس"), "baseline_year")}{textInput(tx(lang, "Source de la base", "Baseline source", "مصدر خط الأساس"), "baseline_source")}</div>
      </fieldset>
      <fieldset className={box}>
        <legend className="px-1 text-small font-medium">{tx(lang, "Cible", "Target", "الهدف")}</legend>
        <p className="mb-3 text-caption text-ink-secondary">{tx(lang, "Une cible n'est publiée qu'avec l'instance d'ISEC CHAD qui l'a validée et la date de validation.", "A target is published only with the ISEC CHAD body that validated it and the validation date.", "لا يُنشر الهدف إلا مع الجهة في ISEC CHAD التي صادقت عليه وتاريخ المصادقة.")}</p>
        <div className="grid gap-3 sm:grid-cols-2">{numInput(tx(lang, "Valeur cible", "Target value", "القيمة المستهدفة"), "target_value")}{yearInput(tx(lang, "Année de la cible", "Target year", "سنة الهدف"), "target_year")}
          {textInput(tx(lang, "Validée par (instance)", "Validated by (body)", "صادقت عليه (الجهة)"), "target_validated_by", 200)}{dateInput(tx(lang, "Validée le", "Validated on", "تاريخ المصادقة"), "target_validated_on", today)}</div>
      </fieldset>
      <fieldset className={box}>
        <legend className="px-1 text-small font-medium">{tx(lang, "Dernière valeur", "Latest value", "آخر قيمة")}</legend>
        <div className="grid gap-3 sm:grid-cols-2">{numInput(tx(lang, "Valeur", "Value", "القيمة"), "latest_value")}
          <label className="block text-small font-medium">{tx(lang, "Statut de la valeur", "Value status", "حالة القيمة")}<select className={inputCls} value={i.value_status ?? ""} onChange={(e) => set({ value_status: (e.target.value || null) as ValueStatus | null })}><option value="">—</option><option value="declared">{tx(lang, "Déclarée par ISEC CHAD", "Declared by ISEC CHAD", "مُصرَّح بها من ISEC CHAD")}</option><option value="verified">{tx(lang, "Vérifiée de façon indépendante", "Independently verified", "مُتحقَّق منها بصورة مستقلة")}</option></select></label>
          {dateInput(tx(lang, "Début de la période", "Period start", "بداية الفترة"), "value_period_start")}{dateInput(tx(lang, "Fin de la période", "Period end", "نهاية الفترة"), "value_period_end")}
          <div className="sm:col-span-2">{textInput(tx(lang, "Source de la valeur", "Value source", "مصدر القيمة"), "value_source")}</div></div>
        {i.level !== "output" && <p className="mt-3 text-caption text-ink-secondary">{tx(lang, "Pour un effet ou un impact, la valeur n'est publiée que vérifiée de façon indépendante.", "For an outcome or impact, the value is published only when independently verified.", "بالنسبة للنتيجة المباشرة أو الأثر، لا تُنشر القيمة إلا بعد تحقق مستقل.")}</p>}
        {verified && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {textInput(tx(lang, "Organisme indépendant", "Independent organisation", "الجهة المستقلة"), "verified_by", 200)}{dateInput(tx(lang, "Vérifiée le", "Verified on", "تاريخ التحقق"), "verified_on", today)}
            <label className="block text-small font-medium sm:col-span-2">{tx(lang, "Document de preuve public (https)", "Public evidence document (https)", "وثيقة الدليل المنشورة (https)")}<input type="url" className={inputCls} placeholder="https://" value={i.evidence_url ?? ""} onChange={(e) => set({ evidence_url: e.target.value })} /></label>
          </div>
        )}
      </fieldset>
    </Drawer>
  );
}
