import type { Locale } from "@/i18n/locale";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { GEO, LANG_NAME, PUBLICATION_TYPE, THEMES, labelOf, type PublicationType } from "@/content/library";
import { CONTENT_AVAILABLE, contentApi, slugify, useAsync, type EditorialStatus, type Publication } from "@/lib/content";
import { useAuth } from "@/lib/auth";
import { RequireAuth } from "@/components/auth";
import { Button, EmptyState, Section, btn } from "@/components/ui";
import { Drawer, RoleNotice, ServerOnly, StatusBadge, WorkflowActions, errMsg, inputCls } from "@/components/editorial";
import { Seo } from "@/components/layout/Seo";
import { ListSkeleton, LoadError } from "./News";

/** Mirrors the database publish guard so the reason is visible before the server refuses. */
export function publicationBlockers(p: Partial<Publication>, lang: Locale): string[] {
  const fr = lang === "fr", ar = lang === "ar";
  const out: string[] = [];
  if (!p.authors?.length) out.push(ar ? "المؤلف" : fr ? "auteur" : "author");
  if (!p.published_on) out.push(ar ? "التاريخ" : fr ? "date" : "date");
  if (!p.publisher?.trim()) out.push(ar ? "المصدر" : fr ? "source" : "source");
  if (!p.themes?.length) out.push(ar ? "الموضوع" : fr ? "thème" : "theme");
  if (!p.geographies?.length) out.push(ar ? "النطاق الجغرافي" : fr ? "géographie" : "geography");
  return out;
}

export default function AdminLibrary() {
  const { lang } = useLocale();
  if (!CONTENT_AVAILABLE) return <ServerOnly title={lang === "ar" ? "إدارة المكتبة" : lang === "fr" ? "Gestion de la bibliothèque" : "Library management"} />;
  return <RequireAuth need="staff"><Inner /></RequireAuth>;
}

function Inner() {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const res = useAsync(() => contentApi.staffPublications(), []);
  const [editing, setEditing] = useState<Partial<Publication> | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const say = (m: string) => { setFlash(m); setTimeout(() => setFlash(null), 6000); };
  const status = async (p: Publication, s: EditorialStatus) => { try { await contentApi.setPublicationStatus(p.id, s); say(`${p.title} → ${s}`); res.reload(); } catch (e) { say(errMsg(e, lang)); } };
  const remove = async (p: Publication) => {
    if (!confirm(ar ? `حذف «${p.title}» نهائيًا؟` : fr ? `Supprimer définitivement « ${p.title} » ?` : `Permanently delete “${p.title}”?`)) return;
    try { await contentApi.deletePublication(p.id); res.reload(); } catch (e) { say(errMsg(e, lang)); }
  };
  const rows = res.data ?? [];

  return (
    <>
      <Seo title={ar ? "إدارة المكتبة" : fr ? "Gestion de la bibliothèque" : "Library management"} noindex />
      <Section className="!pt-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow">CMS · Data Lab</p><h1 className="text-h1">{ar ? "المكتبة البحثية" : fr ? "Bibliothèque de recherche" : "Research library"}</h1></div>
          <Button onClick={() => setEditing({ language: lang, doc_type: "report", authors: [], themes: [], geographies: [], agac_produced: false })}><Plus aria-hidden className="size-4" />{ar ? "إضافة وثيقة" : fr ? "Ajouter un document" : "Add a document"}</Button>
        </div>
        <RoleNotice isAdmin={auth.isAdmin} />
        <div role="status" aria-live="polite" className="min-h-[1.5rem] text-small font-medium text-forest">{flash}</div>
        {res.status === "loading" && <ListSkeleton />}
        {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
        {res.status === "ready" && rows.length === 0 && <EmptyState title={ar ? "لا توجد وثائق بعد" : fr ? "Aucun document" : "No documents yet"}>{ar ? "أضف أول وثيقة مع بيانات وصفية كاملة." : fr ? "Ajoutez le premier document avec ses métadonnées complètes." : "Add the first document with complete metadata."}</EmptyState>}
        {res.status === "ready" && rows.length > 0 && (
          <div className="relative overflow-x-auto rounded-lg border hairline bg-surface-elevated">
            <table className="w-full min-w-[760px] text-start text-small">
              <caption className="sr-only">{ar ? "الوثائق" : fr ? "Documents" : "Documents"}</caption>
              <thead className="border-b hairline bg-ivory text-caption uppercase tracking-wide text-ink-secondary">
                <tr><th scope="col" className="p-3">{ar ? "وثيقة" : fr ? "Document" : "Document"}</th><th scope="col" className="p-3">{ar ? "الحالة" : fr ? "Statut" : "Status"}</th><th scope="col" className="p-3">{ar ? "عمليات التحقق" : fr ? "Contrôles" : "Checks"}</th><th scope="col" className="p-3 text-end">Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const missing = publicationBlockers(p, lang);
                  return (
                    <tr key={p.id} className="border-b hairline align-top last:border-0">
                      <th scope="row" className="p-3 text-start font-medium">{p.title}<span className="block text-caption font-normal text-ink-secondary">{labelOf(PUBLICATION_TYPE, p.doc_type, lang)} · {p.authors.join(", ") || "n.d."} · {p.published_on ?? "n.d."}</span></th>
                      <td className="p-3"><StatusBadge s={p.status} /></td>
                      <td className="p-3 text-caption">{missing.length ? <span className="text-status-error">✕ {ar ? "ناقص: " : fr ? "Manque : " : "Missing: "}{missing.join(", ")}</span> : <span className="text-forest">✓ {ar ? "البيانات الوصفية مكتملة" : fr ? "Métadonnées complètes" : "Metadata complete"}</span>}</td>
                      <td className="p-3"><div className="flex flex-wrap justify-end gap-1.5">
                        <button type="button" className={btn("ghost", "sm")} onClick={() => setEditing(p)}><Pencil aria-hidden className="size-3.5" />{ar ? "تعديل" : fr ? "Modifier" : "Edit"}</button>
                        <WorkflowActions status={p.status} isAdmin={auth.isAdmin} blocked={missing.length ? (ar ? "بيانات وصفية ناقصة" : fr ? "Métadonnées incomplètes" : "Incomplete metadata") : null} onStatus={(s) => status(p, s)} />
                        {auth.isAdmin && <button type="button" className={btn("ghost", "sm")} onClick={() => remove(p)}><Trash2 aria-hidden className="size-3.5" /><span className="sr-only">{ar ? "حذف" : fr ? "Supprimer" : "Delete"}</span></button>}
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      {editing && <PublicationEditor initial={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); say(ar ? "حُفظت الوثيقة." : fr ? "Document enregistré." : "Document saved."); res.reload(); }} />}
    </>
  );
}

function PublicationEditor({ initial, onClose, onSaved }: { initial: Partial<Publication>; onClose: () => void; onSaved: () => void }) {
  const { t, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const [p, setP] = useState<Partial<Publication>>(initial);
  const [authors, setAuthors] = useState((initial.authors ?? []).join("; "));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Publication>) => setP({ ...p, ...patch });
  const toggle = (key: "themes" | "geographies", v: string) => set({ [key]: (p[key] ?? []).includes(v) ? (p[key] ?? []).filter((x) => x !== v) : [...(p[key] ?? []), v] });

  async function save() {
    const title = (p.title ?? "").trim();
    if (!title) return setErr(ar ? "العنوان إلزامي." : fr ? "Le titre est requis." : "Title is required.");
    if (p.url && !/^https:\/\//.test(p.url)) return setErr(ar ? "يجب أن يبدأ الرابط بـ https://" : fr ? "Le lien doit commencer par https://" : "The link must start with https://");
    if (!/^[a-z]{2}$/.test(p.language ?? "")) return setErr(ar ? "اللغة: رمز من حرفين (fr، en، ar…)." : fr ? "Langue : code à deux lettres (fr, en, ar…)." : "Language: two-letter code (fr, en, ar…).");
    setBusy(true); setErr(null);
    try {
      await contentApi.savePublication({
        id: p.id, slug: slugify(p.slug?.trim() || title), title, authors: authors.split(";").map((x) => x.trim()).filter(Boolean),
        publisher: p.publisher?.trim() || null, published_on: p.published_on || null, url: p.url?.trim() || null, language: p.language, doc_type: p.doc_type,
        themes: p.themes ?? [], geographies: p.geographies ?? [], abstract_fr: p.abstract_fr?.trim() || null, abstract_en: p.abstract_en?.trim() || null, abstract_ar: p.abstract_ar?.trim() || null,
        references_text: p.references_text?.trim() || null, agac_produced: !!p.agac_produced,
      });
      onSaved();
    } catch (e) { setErr(errMsg(e, lang)); } finally { setBusy(false); }
  }
  const chip = (on: boolean) => `rounded-full border px-2.5 py-1 text-caption ${on ? "border-canopy bg-canopy text-ivory" : "border-line-strong/60 bg-surface-elevated"}`;
  const extraThemes = (p.themes ?? []).filter((x) => !THEMES[x]);

  return (
    <Drawer title={p.id ? (ar ? "تعديل الوثيقة" : fr ? "Modifier le document" : "Edit document") : (ar ? "وثيقة جديدة" : fr ? "Nouveau document" : "New document")} onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>{ar ? "إلغاء" : fr ? "Annuler" : "Cancel"}</Button><Button onClick={save} disabled={busy} aria-busy={busy}>{busy ? (ar ? "جارٍ الحفظ…" : fr ? "Enregistrement…" : "Saving…") : (ar ? "حفظ" : fr ? "Enregistrer" : "Save")}</Button></>}>
      {err && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{err}</div>}
      <label className="block text-small font-medium">{ar ? "العنوان (بلغة الوثيقة)" : fr ? "Titre (dans la langue du document)" : "Title (in the document's language)"}<input autoFocus className={inputCls} value={p.title ?? ""} onChange={(e) => set({ title: e.target.value })} /></label>
      <label className="block text-small font-medium">{ar ? "المؤلف (المؤلفون)، يُفصل بينهم بـ «;»" : fr ? "Auteur(s), séparés par « ; »" : "Author(s), separated by “;”"}<input className={inputCls} value={authors} onChange={(e) => setAuthors(e.target.value)} placeholder="Nom, P.; Name, F." /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-small font-medium">{ar ? "المصدر / الناشر" : fr ? "Source / éditeur" : "Source / publisher"}<input className={inputCls} value={p.publisher ?? ""} onChange={(e) => set({ publisher: e.target.value })} /></label>
        <label className="block text-small font-medium">{ar ? "تاريخ النشر" : fr ? "Date de publication" : "Publication date"}<input type="date" className={inputCls} value={p.published_on ?? ""} onChange={(e) => set({ published_on: e.target.value })} /></label>
        <label className="block text-small font-medium">{ar ? "الرابط الرسمي (https)" : fr ? "Lien officiel (https)" : "Official link (https)"}<input type="url" className={inputCls} value={p.url ?? ""} placeholder="https://" onChange={(e) => set({ url: e.target.value })} /></label>
        <label className="block text-small font-medium">{ar ? "النوع" : fr ? "Type" : "Type"}<select className={inputCls} value={p.doc_type} onChange={(e) => set({ doc_type: e.target.value as PublicationType })}>{(Object.keys(PUBLICATION_TYPE) as PublicationType[]).map((k) => <option key={k} value={k}>{t(PUBLICATION_TYPE[k])}</option>)}</select></label>
        <label className="block text-small font-medium">{ar ? "لغة الوثيقة" : fr ? "Langue du document" : "Document language"}<select className={inputCls} value={p.language} onChange={(e) => set({ language: e.target.value })}>{Object.keys(LANG_NAME).map((k) => <option key={k} value={k}>{labelOf(LANG_NAME, k, lang)}</option>)}</select></label>
        <label className="flex items-center gap-2 self-end pb-2 text-small"><input type="checkbox" className="accent-canopy" checked={!!p.agac_produced} onChange={(e) => set({ agac_produced: e.target.checked })} />{ar ? "من إنتاج AGAC" : fr ? "Produit par l'AGAC" : "Produced by AGAC"}</label>
      </div>
      <fieldset><legend className="mb-2 text-small font-medium">{ar ? "المواضيع" : fr ? "Thèmes" : "Themes"}</legend>
        <div className="flex flex-wrap gap-1.5">{[...Object.keys(THEMES), ...extraThemes].map((k) => <button key={k} type="button" aria-pressed={(p.themes ?? []).includes(k)} className={chip((p.themes ?? []).includes(k))} onClick={() => toggle("themes", k)}>{labelOf(THEMES, k, lang)}</button>)}</div>
      </fieldset>
      <fieldset><legend className="mb-2 text-small font-medium">{ar ? "النطاق الجغرافي" : fr ? "Pertinence géographique" : "Geographic relevance"}</legend>
        <div className="flex flex-wrap gap-1.5">{Object.keys(GEO).map((k) => <button key={k} type="button" aria-pressed={(p.geographies ?? []).includes(k)} className={chip((p.geographies ?? []).includes(k))} onClick={() => toggle("geographies", k)}>{labelOf(GEO, k, lang)}</button>)}</div>
      </fieldset>
      <label className="block text-small font-medium">{ar ? "الملخص (FR)" : fr ? "Résumé (FR)" : "Abstract (FR)"}<textarea rows={4} className={inputCls} value={p.abstract_fr ?? ""} onChange={(e) => set({ abstract_fr: e.target.value })} /></label>
      <label className="block text-small font-medium">{ar ? "الملخص (EN)" : fr ? "Résumé (EN)" : "Abstract (EN)"}<textarea rows={4} className={inputCls} value={p.abstract_en ?? ""} onChange={(e) => set({ abstract_en: e.target.value })} /></label>
      <label className="block text-small font-medium">{ar ? "الملخص (AR، اختياري)" : fr ? "Résumé (AR, facultatif)" : "Abstract (AR, optional)"}<textarea rows={4} className={inputCls} value={p.abstract_ar ?? ""} onChange={(e) => set({ abstract_ar: e.target.value })} /></label>
      <label className="block text-small font-medium">{ar ? "المراجع (مرجع في كل سطر)" : fr ? "Références (une par ligne)" : "References (one per line)"}<textarea rows={4} className={inputCls} value={p.references_text ?? ""} onChange={(e) => set({ references_text: e.target.value })} /></label>
      <p className="text-caption text-ink-secondary">{ar ? "يتطلب النشر: المؤلف والتاريخ والمصدر وموضوعًا واحدًا ومنطقة واحدة على الأقل." : fr ? "Publication possible uniquement avec : auteur, date, source, au moins un thème et une zone géographique." : "Publishing requires: author, date, source, at least one theme and one region."}</p>
    </Drawer>
  );
}
