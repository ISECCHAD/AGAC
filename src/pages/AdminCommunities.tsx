import { field } from "@/i18n/field";
import type { Locale } from "@/i18n/locale";
import { useState } from "react";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { THEMES, labelOf } from "@/content/library";
import { CONTENT_AVAILABLE, slugify, useAsync, type EditorialStatus } from "@/lib/content";
import { connectApi, type Community } from "@/lib/connect";
import { useAuth } from "@/lib/auth";
import { RequireAuth } from "@/components/auth";
import { Button, EmptyState, Section, btn } from "@/components/ui";
import { Drawer, RoleNotice, ServerOnly, StatusBadge, WorkflowActions, errMsg, inputCls } from "@/components/editorial";
import { Seo } from "@/components/layout/Seo";
import { ListSkeleton, LoadError } from "./News";

/** Mirrors the database publish guard. */
export function communityBlockers(c: Partial<Community>, lang: Locale): string[] {
  const fr = lang === "fr", ar = lang === "ar";
  const out: string[] = [];
  if (!c.name_fr?.trim() || !c.name_en?.trim()) out.push(ar ? "الأسماء بالفرنسية والإنجليزية" : fr ? "noms FR et EN" : "FR and EN names");
  if (!c.description_fr?.trim() || !c.description_en?.trim()) out.push(ar ? "الأوصاف بالفرنسية والإنجليزية" : fr ? "descriptions FR et EN" : "FR and EN descriptions");
  return out;
}

export default function AdminCommunities() {
  const { lang } = useLocale();
  if (!CONTENT_AVAILABLE) return <ServerOnly title={lang === "ar" ? "إدارة المجتمعات" : lang === "fr" ? "Gestion des communautés" : "Community management"} />;
  return <RequireAuth need="staff"><Inner /></RequireAuth>;
}

function Inner() {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const res = useAsync(() => connectApi.staffCommunities(), []);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [membersOf, setMembersOf] = useState<Community | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const say = (m: string) => { setFlash(m); setTimeout(() => setFlash(null), 6000); };
  const guard = async (fn: () => Promise<void>, okText: string) => { try { await fn(); say(okText); res.reload(); } catch (e) { say(errMsg(e, lang)); } };
  const rows = res.data ?? [];
  const current = editing && editing !== "new" ? rows.find((c) => c.id === editing) : undefined;

  return (
    <>
      <Seo title={ar ? "إدارة المجتمعات" : fr ? "Gestion des communautés" : "Community management"} noindex />
      <Section className="!pt-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow">CMS · AGAC Connect</p><h1 className="text-h1">{ar ? "المجتمعات" : fr ? "Communautés" : "Communities"}</h1></div>
          <Button onClick={() => setEditing("new")}><Plus aria-hidden className="size-4" />{ar ? "مجتمع جديد" : fr ? "Nouvelle communauté" : "New community"}</Button>
        </div>
        <RoleNotice isAdmin={auth.isAdmin} />
        <div role="status" aria-live="polite" className="min-h-[1.5rem] text-small font-medium text-forest">{flash}</div>
        {res.status === "loading" && <ListSkeleton />}
        {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
        {res.status === "ready" && rows.length === 0 && <EmptyState title={ar ? "لا توجد مجتمعات بعد" : fr ? "Aucune communauté" : "No communities yet"}>{ar ? "أنشئ مجتمعًا موضوعيًا؛ يمكن للأعضاء الانضمام إليه بعد نشره." : fr ? "Créez une communauté thématique ; elle sera ouverte aux membres une fois publiée." : "Create a thematic community; members can join once it is published."}</EmptyState>}
        {res.status === "ready" && rows.length > 0 && (
          <div className="relative overflow-x-auto rounded-lg border hairline bg-surface-elevated">
            <table className="w-full min-w-[760px] text-start text-small">
              <caption className="sr-only">{ar ? "المجتمعات" : fr ? "Communautés" : "Communities"}</caption>
              <thead className="border-b hairline bg-ivory text-caption uppercase tracking-wide text-ink-secondary">
                <tr><th scope="col" className="p-3">{ar ? "مجتمع" : fr ? "Communauté" : "Community"}</th><th scope="col" className="p-3">{ar ? "الحالة" : fr ? "Statut" : "Status"}</th><th scope="col" className="p-3">{ar ? "عمليات التحقق" : fr ? "Contrôles" : "Checks"}</th><th scope="col" className="p-3 text-end">Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const missing = communityBlockers(c, lang);
                  const name = field(c, "name", lang).text;
                  return (
                    <tr key={c.id} className="border-b hairline align-top last:border-0">
                      <th scope="row" className="p-3 text-start font-medium">{name}
                        <span className="block font-mono text-caption font-normal text-ink-secondary">/{c.slug}{c.theme ? ` · ${labelOf(THEMES, c.theme, lang)}` : ""}</span></th>
                      <td className="p-3"><StatusBadge s={c.status} /></td>
                      <td className="p-3 text-caption">{missing.length ? <span className="text-status-error">✕ {ar ? "ناقص: " : fr ? "Manque : " : "Missing: "}{missing.join(", ")}</span> : <span className="text-forest">✓ {ar ? "جاهز للنشر" : fr ? "Prête à publier" : "Ready to publish"}</span>}</td>
                      <td className="p-3"><div className="flex flex-wrap justify-end gap-1.5">
                        <button type="button" className={btn("ghost", "sm")} onClick={() => setEditing(c.id)}><Pencil aria-hidden className="size-3.5" />{ar ? "تعديل" : fr ? "Modifier" : "Edit"}</button>
                        <WorkflowActions status={c.status} isAdmin={auth.isAdmin} blocked={missing.length ? (ar ? "مجتمع غير مكتمل" : fr ? "Communauté incomplète" : "Incomplete community") : null}
                          onStatus={(s: EditorialStatus) => guard(() => connectApi.setCommunityStatus(c.id, s), `${name} → ${s}`)} />
                        {auth.isAdmin && <button type="button" className={btn("secondary", "sm")} onClick={() => setMembersOf(c)}><Users aria-hidden className="size-3.5" />{ar ? "الأعضاء" : fr ? "Membres" : "Members"}</button>}
                        {auth.isAdmin && <button type="button" className={btn("ghost", "sm")} onClick={() => confirm(ar ? "حذف هذا المجتمع ومنشوراته وعضوياته نهائيًا؟" : fr ? "Supprimer définitivement cette communauté, ses messages et ses adhésions ?" : "Permanently delete this community, its posts and memberships?") && guard(() => connectApi.deleteCommunity(c.id), ar ? "حُذف المجتمع." : fr ? "Communauté supprimée." : "Community deleted.")}><Trash2 aria-hidden className="size-3.5" /><span className="sr-only">{ar ? `حذف ${name}` : fr ? `Supprimer ${name}` : `Delete ${name}`}</span></button>}
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      {editing && (editing === "new" || current) && <CommunityEditor key={editing} initial={current} onClose={() => setEditing(null)}
        onSaved={(text) => { say(text); res.reload(); setEditing(null); }} />}
      {membersOf && <MembersPanel c={membersOf} onClose={() => setMembersOf(null)} />}
    </>
  );
}

const EMPTY: Partial<Community> = { name_fr: "", name_en: "", slug: "", description_fr: "", description_en: "", theme: null };

function CommunityEditor({ initial, onClose, onSaved }: { initial?: Community; onClose: () => void; onSaved: (text: string) => void }) {
  const { t, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const [c, setC] = useState<Partial<Community>>(initial ?? EMPTY);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Community>) => setC({ ...c, ...patch });

  async function save() {
    if (!c.name_fr?.trim() || !c.name_en?.trim()) return setErr(ar ? "أدخل الاسمين بالفرنسية والإنجليزية." : fr ? "Indiquez les noms FR et EN." : "Enter the FR and EN names.");
    const slug = slugify(c.slug?.trim() || c.name_fr || "");
    if (!slug) return setErr(ar ? "معرّف الرابط غير صالح." : fr ? "Identifiant d'URL invalide." : "Invalid URL slug.");
    setBusy(true); setErr(null);
    try {
      await connectApi.saveCommunity({ id: c.id, slug, name_fr: c.name_fr.trim(), name_en: c.name_en.trim(), name_ar: c.name_ar?.trim() || null,
        description_fr: c.description_fr?.trim() || null, description_en: c.description_en?.trim() || null, description_ar: c.description_ar?.trim() || null, theme: c.theme || null });
      onSaved(ar ? "حُفظ المجتمع." : fr ? "Communauté enregistrée." : "Community saved.");
    } catch (e) { setErr(errMsg(e, lang)); } finally { setBusy(false); }
  }

  return (
    <Drawer title={initial ? (ar ? "تعديل المجتمع" : fr ? "Modifier la communauté" : "Edit community") : (ar ? "مجتمع جديد" : fr ? "Nouvelle communauté" : "New community")} onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>{ar ? "إغلاق" : fr ? "Fermer" : "Close"}</Button><Button onClick={save} disabled={busy} aria-busy={busy}>{busy ? (ar ? "جارٍ الحفظ…" : fr ? "Enregistrement…" : "Saving…") : (ar ? "حفظ المجتمع" : fr ? "Enregistrer la communauté" : "Save community")}</Button></>}>
      {err && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{err}</div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-small font-medium">{ar ? "الاسم (FR)" : fr ? "Nom (FR)" : "Name (FR)"}<input lang="fr" maxLength={120} className={inputCls} value={c.name_fr ?? ""} onChange={(e) => set({ name_fr: e.target.value })} /></label>
        <label className="block text-small font-medium">{ar ? "الاسم (EN)" : fr ? "Nom (EN)" : "Name (EN)"}<input lang="en" maxLength={120} className={inputCls} value={c.name_en ?? ""} onChange={(e) => set({ name_en: e.target.value })} /></label>
        <label className="block text-small font-medium">{ar ? "الاسم (AR، اختياري)" : fr ? "Nom (AR, facultatif)" : "Name (AR, optional)"}<input lang="ar" dir="rtl" maxLength={120} className={inputCls} value={c.name_ar ?? ""} onChange={(e) => set({ name_ar: e.target.value })} /></label>
      </div>
      <label className="block text-small font-medium">{ar ? "معرّف الرابط" : fr ? "Identifiant d'URL" : "URL slug"}<input className={inputCls + " font-mono"} value={c.slug ?? ""} placeholder={slugify(c.name_fr || "") || (ar ? "يُولَّد من الاسم" : fr ? "généré depuis le nom" : "generated from the name")} onChange={(e) => set({ slug: e.target.value })} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-small font-medium">{ar ? "الوصف (FR)" : fr ? "Description (FR)" : "Description (FR)"}<textarea lang="fr" rows={6} maxLength={2000} className={inputCls} value={c.description_fr ?? ""} onChange={(e) => set({ description_fr: e.target.value })} /></label>
        <label className="block text-small font-medium">{ar ? "الوصف (EN)" : fr ? "Description (EN)" : "Description (EN)"}<textarea lang="en" rows={6} maxLength={2000} className={inputCls} value={c.description_en ?? ""} onChange={(e) => set({ description_en: e.target.value })} /></label>
        <label className="block text-small font-medium">{ar ? "الوصف (AR، اختياري)" : fr ? "Description (AR, facultatif)" : "Description (AR, optional)"}<textarea lang="ar" dir="rtl" rows={6} maxLength={2000} className={inputCls} value={c.description_ar ?? ""} onChange={(e) => set({ description_ar: e.target.value })} /></label>
      </div>
      <label className="block text-small font-medium">{ar ? "الموضوع" : fr ? "Thème" : "Theme"}
        <select className={inputCls} value={c.theme ?? ""} onChange={(e) => set({ theme: e.target.value || null })}>
          <option value="">{ar ? "لا شيء" : fr ? "Aucun" : "None"}</option>
          {Object.keys(THEMES).map((k) => <option key={k} value={k}>{t(THEMES[k])}</option>)}
        </select></label>
      <p className="text-caption text-ink-secondary">{ar ? "يُعيَّن المشرفون من بين الأعضاء، في لوحة «الأعضاء» (للمسؤولين فقط)." : fr ? "Les modérateur·rice·s sont désigné·e·s parmi les membres, depuis le panneau « Membres » (administrateur·rice uniquement)." : "Moderators are appointed from members, in the “Members” panel (administrators only)."}</p>
    </Drawer>
  );
}

function MembersPanel({ c, onClose }: { c: Community; onClose: () => void }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const res = useAsync(() => connectApi.members(c.id), [c.id]);
  const [err, setErr] = useState<string | null>(null);
  const run = async (fn: () => Promise<void>) => { setErr(null); try { await fn(); res.reload(); } catch (e) { setErr(errMsg(e, lang)); } };
  const rows = res.data ?? [];
  return (
    <Drawer title={(ar ? "أعضاء " : fr ? "Membres de " : "Members of ") + field(c, "name", lang).text} onClose={onClose} footer={<Button variant="secondary" onClick={onClose}>{ar ? "إغلاق" : fr ? "Fermer" : "Close"}</Button>}>
      {err && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{err}</div>}
      {res.status === "loading" && <ListSkeleton />}
      {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
      {res.status === "ready" && rows.length === 0 && <p className="text-small text-ink-secondary">{ar ? "لا يوجد أعضاء بعد." : fr ? "Aucun membre pour l'instant." : "No members yet."}</p>}
      {rows.length > 0 && (
        <ul className="divide-y divide-line rounded-md border hairline">
          {rows.map((m) => {
            const who = m.display_name ?? (ar ? "عضو بلا اسم" : fr ? "Membre sans nom" : "Unnamed member");
            return (
              <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-small">
                <span><span className="font-medium">{who}</span> <span className="text-caption text-ink-secondary">· {m.role === "moderator" ? (ar ? "مشرف" : fr ? "modérateur·rice" : "moderator") : (ar ? "عضو" : fr ? "membre" : "member")}</span></span>
                <span className="flex gap-1.5">
                  <button type="button" className={btn("secondary", "sm")} onClick={() => run(() => connectApi.setMemberRole(c.id, m.user_id, m.role === "moderator" ? "member" : "moderator"))}>
                    {m.role === "moderator" ? (ar ? "إزالة الإشراف" : fr ? "Retirer la modération" : "Remove moderator") : (ar ? "تعيين مشرفًا" : fr ? "Nommer modérateur·rice" : "Make moderator")}<span className="sr-only"> : {who}</span></button>
                  <button type="button" className={btn("ghost", "sm")} onClick={() => confirm(ar ? `إزالة ${who} من المجتمع؟` : fr ? `Retirer ${who} de la communauté ?` : `Remove ${who} from the community?`) && run(() => connectApi.leave(c.id, m.user_id))}>{ar ? "إزالة" : fr ? "Retirer" : "Remove"}<span className="sr-only"> {who}</span></button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Drawer>
  );
}
