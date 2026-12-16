import { LOCALES, type Locale } from "@/i18n/locale";
import { useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { ARTICLE_CATEGORY, type ArticleCategory, labelOf } from "@/content/library";
import { CONTENT_AVAILABLE, contentApi, slugify, useAsync, type Article, type EditorialStatus } from "@/lib/content";
import { useAuth } from "@/lib/auth";
import { RequireAuth } from "@/components/auth";
import { Button, EmptyState, Section, btn } from "@/components/ui";
import { Drawer, RoleNotice, ServerOnly, StatusBadge, WorkflowActions, errMsg, inputCls, splitList } from "@/components/editorial";
import { RichText } from "@/components/RichText";
import { Seo } from "@/components/layout/Seo";
import { ListSkeleton, LoadError } from "./News";

export default function AdminNews() {
  const { lang } = useLocale();
  if (!CONTENT_AVAILABLE) return <ServerOnly title={lang === "ar" ? "إدارة الأخبار" : lang === "fr" ? "Gestion des actualités" : "News management"} />;
  return <RequireAuth need="staff"><Inner /></RequireAuth>;
}

function Inner() {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const res = useAsync(() => contentApi.staffArticles(), []);
  const [editing, setEditing] = useState<Partial<Article> | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const say = (m: string) => { setFlash(m); setTimeout(() => setFlash(null), 6000); };

  const status = async (a: Article, s: EditorialStatus) => {
    try { await contentApi.setArticleStatus(a.id, s); say(`${a.title} → ${s}`); res.reload(); } catch (e) { say(errMsg(e, lang)); }
  };
  const remove = async (a: Article) => {
    if (!confirm(ar ? `حذف «${a.title}» نهائيًا؟` : fr ? `Supprimer définitivement « ${a.title} » ?` : `Permanently delete “${a.title}”?`)) return;
    try { await contentApi.deleteArticle(a.id); say(ar ? "حُذف المقال." : fr ? "Article supprimé." : "Article deleted."); res.reload(); } catch (e) { say(errMsg(e, lang)); }
  };
  const groups = res.data ?? [];

  return (
    <>
      <Seo title={ar ? "إدارة الأخبار" : fr ? "Gestion des actualités" : "News management"} noindex />
      <Section className="!pt-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow">CMS</p><h1 className="text-h1">{ar ? "أخبار وتحليلات" : fr ? "Actualités & analyses" : "News & insights"}</h1></div>
          <Button onClick={() => setEditing({ locale: lang, category: "news", tags: [], featured: false, body: "" })}><Plus aria-hidden className="size-4" />{ar ? "مقال جديد" : fr ? "Nouvel article" : "New article"}</Button>
        </div>
        <RoleNotice isAdmin={auth.isAdmin} />
        <div role="status" aria-live="polite" className="min-h-[1.5rem] text-small font-medium text-forest">{flash}</div>
        {res.status === "loading" && <ListSkeleton />}
        {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
        {res.status === "ready" && groups.length === 0 && <EmptyState title={ar ? "لا توجد مقالات بعد" : fr ? "Aucun article" : "No articles yet"}>{ar ? "أنشئ أول مقال؛ يبقى مسودة حتى المصادقة عليه." : fr ? "Créez le premier article ; il restera en brouillon jusqu'à validation." : "Create the first article; it stays a draft until validated."}</EmptyState>}
        {res.status === "ready" && groups.length > 0 && (
          <div className="relative overflow-x-auto rounded-lg border hairline bg-surface-elevated">
            <table className="w-full min-w-[760px] text-start text-small">
              <caption className="sr-only">{ar ? "المقالات" : fr ? "Articles" : "Articles"}</caption>
              <thead className="border-b hairline bg-ivory text-caption uppercase tracking-wide text-ink-secondary">
                <tr><th scope="col" className="p-3">{ar ? "العنوان" : fr ? "Titre" : "Title"}</th><th scope="col" className="p-3">{ar ? "اللغة" : fr ? "Langue" : "Lang."}</th><th scope="col" className="p-3">{ar ? "الحالة" : fr ? "Statut" : "Status"}</th><th scope="col" className="p-3 text-end">Actions</th></tr>
              </thead>
              <tbody>
                {groups.map((a) => {
                  const missing = LOCALES.filter((l) => !groups.some((x) => x.translation_group === a.translation_group && x.locale === l));
                  return (
                    <tr key={a.id} className="border-b hairline align-top last:border-0">
                      <th scope="row" className="p-3 text-start font-medium">{a.title}
                        <span className="block font-mono text-caption font-normal text-ink-secondary">/{a.slug} · {labelOf(ARTICLE_CATEGORY, a.category, lang)}{a.featured ? " · ★" : ""}</span>
                        {missing.filter((l) => l !== "ar").length > 0 && <span className="block text-caption font-normal text-status-warning">{ar ? "نسخة ناقصة: " : fr ? "Version manquante : " : "Missing version: "}{missing.filter((l) => l !== "ar").map((l) => l.toUpperCase()).join(", ")}</span>}
                      </th>
                      <td className="p-3 font-mono uppercase">{a.locale}</td>
                      <td className="p-3"><StatusBadge s={a.status} /></td>
                      <td className="p-3"><div className="flex flex-wrap justify-end gap-1.5">
                        <button type="button" className={btn("ghost", "sm")} onClick={() => setEditing(a)}><Pencil aria-hidden className="size-3.5" />{ar ? "تعديل" : fr ? "Modifier" : "Edit"}</button>
                        {missing.map((l) => <button key={l} type="button" className={btn("ghost", "sm")} onClick={() => setEditing({ translation_group: a.translation_group, locale: l, category: a.category, tags: a.tags, byline: a.byline, featured: a.featured, body: "" })}>{ar ? "ترجمة" : fr ? "Traduire" : "Translate"} ({l.toUpperCase()})</button>)}
                        <WorkflowActions status={a.status} isAdmin={auth.isAdmin} blocked={!a.body.trim() ? (ar ? "متن فارغ" : fr ? "Corps vide" : "Empty body") : null} onStatus={(s) => status(a, s)} />
                        {auth.isAdmin && <button type="button" className={btn("ghost", "sm")} onClick={() => remove(a)}><Trash2 aria-hidden className="size-3.5" /><span className="sr-only">{ar ? "حذف" : fr ? "Supprimer" : "Delete"}</span></button>}
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      {editing && <ArticleEditor initial={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); say(ar ? "حُفظ المقال." : fr ? "Article enregistré." : "Article saved."); res.reload(); }} />}
    </>
  );
}

function ArticleEditor({ initial, onClose, onSaved }: { initial: Partial<Article>; onClose: () => void; onSaved: () => void }) {
  const { t, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const [a, setA] = useState<Partial<Article>>(initial);
  const [tags, setTags] = useState((initial.tags ?? []).join(", "));
  const [preview, setPreview] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Article>) => setA({ ...a, ...patch });

  async function save() {
    const title = (a.title ?? "").trim();
    if (!title) return setErr(ar ? "العنوان إلزامي." : fr ? "Le titre est requis." : "Title is required.");
    const slug = slugify(a.slug?.trim() || title);
    if (!slug) return setErr(ar ? "معرّف الرابط غير صالح." : fr ? "Identifiant d'URL invalide." : "Invalid URL slug.");
    if ((a.summary ?? "").length > 400) return setErr(ar ? "يجب ألا يتجاوز الملخص 400 حرف." : fr ? "Le chapô ne doit pas dépasser 400 caractères." : "Summary must be at most 400 characters.");
    setBusy(true); setErr(null);
    try {
      await contentApi.saveArticle({ id: a.id, translation_group: a.translation_group, locale: a.locale, slug, title, summary: a.summary?.trim() || null, body: a.body ?? "", category: a.category, tags: splitList(tags).map(slugify).filter(Boolean), byline: a.byline?.trim() || null, featured: !!a.featured });
      onSaved();
    } catch (e) { setErr(errMsg(e, lang)); } finally { setBusy(false); }
  }

  return (
    <Drawer title={a.id ? (ar ? "تعديل المقال" : fr ? "Modifier l'article" : "Edit article") : a.translation_group ? (ar ? "ترجمة جديدة" : fr ? "Nouvelle traduction" : "New translation") : (ar ? "مقال جديد" : fr ? "Nouvel article" : "New article")} onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>{ar ? "إلغاء" : fr ? "Annuler" : "Cancel"}</Button><Button onClick={save} disabled={busy} aria-busy={busy}>{busy ? (ar ? "جارٍ الحفظ…" : fr ? "Enregistrement…" : "Saving…") : (ar ? "حفظ" : fr ? "Enregistrer" : "Save")}</Button></>}>
      {err && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{err}</div>}
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-small font-medium">{ar ? "اللغة" : fr ? "Langue" : "Language"}
          <select className={inputCls} value={a.locale} disabled={!!a.id || !!a.translation_group} onChange={(e) => set({ locale: e.target.value as Locale })}><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></label>
        <label className="block text-small font-medium sm:col-span-2">{ar ? "الفئة" : fr ? "Catégorie" : "Category"}
          <select className={inputCls} value={a.category} onChange={(e) => set({ category: e.target.value as ArticleCategory })}>{(Object.keys(ARTICLE_CATEGORY) as ArticleCategory[]).map((c) => <option key={c} value={c}>{t(ARTICLE_CATEGORY[c])}</option>)}</select></label>
      </div>
      <label className="block text-small font-medium">{ar ? "العنوان" : fr ? "Titre" : "Title"}<input autoFocus className={inputCls} maxLength={200} value={a.title ?? ""} onChange={(e) => set({ title: e.target.value })} /></label>
      <label className="block text-small font-medium">{ar ? "معرّف الرابط" : fr ? "Identifiant d'URL" : "URL slug"}<input className={inputCls + " font-mono"} value={a.slug ?? ""} placeholder={slugify(a.title ?? "") || (ar ? "يُولَّد من العنوان" : fr ? "généré depuis le titre" : "generated from title")} onChange={(e) => set({ slug: e.target.value })} /></label>
      <label className="block text-small font-medium">{ar ? "الملخص" : fr ? "Chapô (résumé)" : "Summary"} <span className="font-normal text-ink-secondary">({(a.summary ?? "").length}/400)</span><textarea rows={2} className={inputCls} value={a.summary ?? ""} onChange={(e) => set({ summary: e.target.value })} /></label>
      <div>
        <div className="flex items-center justify-between">
          <span className="text-small font-medium">{ar ? "متن المقال" : fr ? "Corps de l'article" : "Article body"}</span>
          <button type="button" className={btn("ghost", "sm")} aria-pressed={preview} onClick={() => setPreview(!preview)}><Eye aria-hidden className="size-3.5" />{preview ? (ar ? "تعديل" : fr ? "Modifier" : "Edit") : (ar ? "معاينة" : fr ? "Aperçu" : "Preview")}</button>
        </div>
        {preview
          ? <div className="mt-1 min-h-[16rem] rounded-md border hairline bg-surface-elevated p-4"><RichText source={a.body ?? ""} className="space-y-4 text-body" /></div>
          : <textarea aria-label={ar ? "متن المقال" : fr ? "Corps de l'article" : "Article body"} rows={14} className={inputCls + " font-mono"} value={a.body ?? ""} onChange={(e) => set({ body: e.target.value })} />}
        <p className="mt-1 text-caption text-ink-secondary">{ar ? "التنسيق: ## عنوان، ### عنوان فرعي، - قائمة، > اقتباس، **غامق**، *مائل*، [رابط](https://…)." : fr ? "Mise en forme : ## Titre, ### Sous-titre, - liste, > citation, **gras**, *italique*, [lien](https://…)." : "Formatting: ## Heading, ### Subheading, - list, > quote, **bold**, *italic*, [link](https://…)."}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-small font-medium">{ar ? "التوقيع (المؤلف أو المؤلفون)" : fr ? "Signature (auteur·e·s)" : "Byline (author/s)"}<input className={inputCls} value={a.byline ?? ""} onChange={(e) => set({ byline: e.target.value })} /></label>
        <label className="block text-small font-medium">{ar ? "الوسوم (مفصولة بفواصل)" : fr ? "Mots-clés (séparés par des virgules)" : "Tags (comma-separated)"}<input className={inputCls} value={tags} onChange={(e) => setTags(e.target.value)} /></label>
      </div>
      <label className="flex items-center gap-2 text-small"><input type="checkbox" className="accent-canopy" checked={!!a.featured} onChange={(e) => set({ featured: e.target.checked })} />{ar ? "إبراز هذا المقال" : fr ? "Mettre à la une" : "Feature this article"}</label>
    </Drawer>
  );
}
