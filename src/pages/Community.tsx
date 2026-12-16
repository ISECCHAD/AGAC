import { field } from "@/i18n/field";
import { intlLocale } from "@/i18n/locale";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocation, useParams } from "react-router-dom";
import { ArrowLeft, EyeOff, Flag, Pencil, ShieldCheck, Trash2, Users } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { THEMES, labelOf } from "@/content/library";
import { useAsync } from "@/lib/content";
import { connectApi, type Member, type Post, type Report } from "@/lib/connect";
import { useAuth } from "@/lib/auth";
import { Button, ButtonLink, EmptyState, Notice, Section, Tag, btn } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { LoadError } from "./News";
import { PageLoading } from "./PageLoading";

const MAX = 5000;

export default function CommunityPage() {
  const { slug = "" } = useParams();
  const { to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const loc = useLocation();
  const uid = auth.session?.user.id ?? null;
  const res = useAsync(() => connectApi.community(slug), [slug]);
  const c = res.data;
  const [me, setMe] = useState<Member | null | undefined>(undefined);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const canModerate = auth.isAdmin || me?.role === "moderator";

  const load = useCallback(async () => {
    if (!uid || !c) { setMe(null); setPosts(null); return; }
    const mine = (await connectApi.myMemberships(uid)).find((m) => m.community_id === c.id) ?? null;
    setMe(mine);
    if (mine || auth.isAdmin) {
      const feed = await connectApi.feed(c.id);
      setPosts(feed);
      if (auth.isAdmin || mine?.role === "moderator") setReports(await connectApi.reports(feed.map((p) => p.id)));
    } else setPosts(null);
  }, [uid, c, auth.isAdmin]);
  useEffect(() => { load().catch((e) => setMsg({ ok: false, text: String(e?.message ?? e) })); }, [load]);

  const act = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); await load(); setMsg({ ok: true, text: ok }); }
    catch (e) { setMsg({ ok: false, text: (ar ? "إجراء مرفوض: " : fr ? "Action refusée : " : "Action refused: ") + (e instanceof Error ? e.message : String(e)) }); }
    finally { setBusy(false); }
  };

  const back = <ButtonLink to={to("connect")} variant="ghost" size="sm"><ArrowLeft aria-hidden className="size-4" />AGAC Connect</ButtonLink>;
  if (res.status === "loading") return <PageLoading />;
  if (res.status === "error") return <Section><LoadError error={res.error} onRetry={res.reload} /></Section>;
  if (!c) return <Section><Seo title="404" /><div className="max-w-lg space-y-4">{back}<EmptyState titleAs="h1" title={ar ? "المجتمع غير موجود" : fr ? "Communauté introuvable" : "Community not found"}>{ar ? "هذا المجتمع غير موجود أو غير مفتوح." : fr ? "Cette communauté n'existe pas ou n'est pas ouverte." : "This community does not exist or is not open."}</EmptyState></div></Section>;

  const name = field(c, "name", lang).text;
  return (
    <>
      <Seo title={name} description={field(c, "description", lang).text?.slice(0, 155)} />
      <Section className="!pt-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_19rem]">
          <div className="min-w-0">
            {back}
            {c.theme && <div className="mt-6"><Tag tone="water">{labelOf(THEMES, c.theme, lang)}</Tag></div>}
            <h1 className="mt-3 text-h1">{name}</h1>
            <p className="mt-3 max-w-prose whitespace-pre-line text-ink-secondary">{field(c, "description", lang).text}</p>

            <div role="status" aria-live="polite" className="mt-6 min-h-[1.5rem]">{msg && <p className={msg.ok ? "text-small font-medium text-forest" : "text-small text-status-error"}>{msg.text}</p>}</div>

            {me || auth.isAdmin ? (
              <>
                {me && <Composer busy={busy} onPost={(body) => act(() => connectApi.post(c.id, body), ar ? "نُشر المنشور." : fr ? "Message publié." : "Post published.")} />}
                <h2 className="mb-4 mt-10 text-h2">{ar ? "النقاشات" : fr ? "Discussions" : "Discussions"}</h2>
                {posts === null ? <p className="text-small text-ink-secondary">{ar ? "جارٍ التحميل…" : fr ? "Chargement…" : "Loading…"}</p>
                  : posts.length === 0 ? <EmptyState title={ar ? "لا توجد منشورات بعد" : fr ? "Aucun message pour l'instant" : "No posts yet"}>{ar ? "ابدأ أول نقاش." : fr ? "Lancez la première discussion." : "Start the first discussion."}</EmptyState>
                  : <ol className="space-y-4">{posts.map((p) => <PostItem key={p.id} p={p} uid={uid!} isMember={!!me} canModerate={canModerate} busy={busy} reports={reports.filter((r) => r.post_id === p.id)} act={act} />)}</ol>}
              </>
            ) : (
              <Notice tone="info" className="mt-4" title={ar ? "نقاشات مخصّصة للأعضاء" : fr ? "Discussions réservées aux membres" : "Members-only discussions"}>
                {ar ? "انضم إلى المجتمع لقراءة المنشورات ونشرها." : fr ? "Rejoignez la communauté pour lire et publier des messages." : "Join the community to read and publish posts."}
              </Notice>
            )}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start" aria-label={ar ? "العضوية" : fr ? "Adhésion" : "Membership"}>
            <div className="space-y-3 rounded-lg border hairline bg-surface-elevated p-5">
              <p className="inline-flex items-center gap-1.5 text-small"><Users aria-hidden className="size-4 text-moss-ink" />{c.member_count} {ar ? "عضو (أعضاء)" : fr ? "membre(s)" : "member(s)"}</p>
              {!auth.available ? null : !uid ? (
                <ButtonLink to={`${to("signin")}?next=${encodeURIComponent(loc.pathname)}`} className="w-full justify-center">{ar ? "سجّل الدخول للانضمام" : fr ? "Se connecter pour rejoindre" : "Sign in to join"}</ButtonLink>
              ) : me === undefined ? null : me ? (
                <>
                  <p className="text-small font-medium">{me.role === "moderator" ? (ar ? "أنت مشرف." : fr ? "Vous êtes modérateur·rice." : "You are a moderator.") : (ar ? "أنت عضو." : fr ? "Vous êtes membre." : "You are a member.")}</p>
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => confirm(ar ? "مغادرة هذا المجتمع؟ تبقى منشوراتك مرئية للأعضاء." : fr ? "Quitter cette communauté ? Vos messages restent visibles des membres." : "Leave this community? Your posts remain visible to members.") && act(() => connectApi.leave(c.id, uid), ar ? "غادرت المجتمع." : fr ? "Vous avez quitté la communauté." : "You left the community.")}>{ar ? "مغادرة المجتمع" : fr ? "Quitter la communauté" : "Leave the community"}</Button>
                </>
              ) : (
                <Button className="w-full justify-center" disabled={busy} onClick={() => act(() => connectApi.join(c.id), ar ? "مرحبًا بك في المجتمع!" : fr ? "Bienvenue dans la communauté !" : "Welcome to the community!")}>{ar ? "انضمام" : fr ? "Rejoindre" : "Join"}</Button>
              )}
            </div>
            <Notice tone="integrity" title={ar ? "الميثاق" : fr ? "Charte" : "Charter"}>
              {ar ? "الاحترام المتبادل، ذكر المصادر للوقائع، لا بيانات شخصية لأطراف أخرى، لا استدراج. أبلِغ عن أي منشور مخالف: يمكن للمشرفين إخفاؤه." : fr ? "Respect mutuel, sources citées pour les faits, aucune donnée personnelle de tiers, pas de démarchage. Signalez tout message problématique : les modérateur·rice·s peuvent le masquer." : "Mutual respect, cite sources for facts, no third-party personal data, no solicitation. Report any problematic post: moderators can hide it."}
            </Notice>
          </aside>
        </div>
      </Section>
    </>
  );
}

function Composer({ busy, onPost }: { busy: boolean; onPost: (body: string) => Promise<void> }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const [body, setBody] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const b = body.trim();
    if (!b) return setErr(ar ? "المنشور فارغ." : fr ? "Le message est vide." : "The post is empty.");
    if (b.length > MAX) return setErr(ar ? `يتجاوز المنشور ${MAX} حرفًا.` : fr ? `Le message dépasse ${MAX} caractères.` : `The post exceeds ${MAX} characters.`);
    setErr(null); await onPost(b); setBody("");
  };
  return (
    <form onSubmit={submit} className="space-y-2 rounded-lg border hairline bg-surface-elevated p-4" aria-label={ar ? "منشور جديد" : fr ? "Nouveau message" : "New post"}>
      <label className="block text-small font-medium">{ar ? "منشور جديد" : fr ? "Nouveau message" : "New post"}
        <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} className="mt-1 block w-full rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-small" aria-describedby="composer-count" /></label>
      {err && <p role="alert" className="text-small text-status-error">{err}</p>}
      <div className="flex items-center justify-between">
        <span id="composer-count" className="text-caption text-ink-secondary">{body.length}/{MAX}</span>
        <Button type="submit" size="sm" disabled={busy} aria-busy={busy}>{ar ? "نشر" : fr ? "Publier" : "Publish"}</Button>
      </div>
    </form>
  );
}

function PostItem({ p, uid, isMember, canModerate, busy, reports, act }: { p: Post; uid: string; isMember: boolean; canModerate: boolean; busy: boolean; reports: Report[]; act: (fn: () => Promise<void>, ok: string) => Promise<void> }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const mine = p.author_id === uid;
  const [mode, setMode] = useState<"view" | "edit" | "report" | "hide">("view");
  const [text, setText] = useState("");
  const when = new Intl.DateTimeFormat(intlLocale(lang), { dateStyle: "medium", timeStyle: "short" }).format(new Date(p.created_at));
  const close = () => { setMode("view"); setText(""); };

  return (
    <li className={"rounded-lg border bg-surface-elevated p-4 " + (p.hidden ? "border-dashed border-status-warning/60" : "hairline")}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-small font-semibold">{p.author_name ?? (ar ? "عضو" : fr ? "Membre" : "Member")}{mine && <span className="font-normal text-ink-secondary"> {ar ? "(أنت)" : fr ? "(vous)" : "(you)"}</span>}</p>
        <p className="text-caption text-ink-secondary">{when}{p.edited_at ? (ar ? " · مُعدَّل" : fr ? " · modifié" : " · edited") : ""}</p>
      </div>
      {p.hidden && <p className="mt-2 inline-flex items-center gap-1.5 text-caption font-medium text-status-warning"><EyeOff aria-hidden className="size-3.5" />{ar ? "مخفي من قِبل الإشراف" : fr ? "Masqué par la modération" : "Hidden by moderation"}{p.hidden_reason ? `, ${p.hidden_reason}` : ""}</p>}
      {mode === "edit" ? (
        <form className="mt-2 space-y-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) act(() => connectApi.editPost(p.id, text.trim()), ar ? "عُدّل المنشور." : fr ? "Message modifié." : "Post edited.").then(close); }}>
          <label className="block text-caption font-medium">{ar ? "تعديل المنشور" : fr ? "Modifier le message" : "Edit the post"}<textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} className="mt-1 block w-full rounded-md border border-line-strong px-3 py-2 text-small" /></label>
          <div className="flex gap-2"><Button size="sm" type="submit" disabled={busy}>{ar ? "حفظ" : fr ? "Enregistrer" : "Save"}</Button><Button size="sm" variant="ghost" type="button" onClick={close}>{ar ? "إلغاء" : fr ? "Annuler" : "Cancel"}</Button></div>
        </form>
      ) : <p className="mt-2 whitespace-pre-line break-words text-small">{p.body}</p>}

      {(mode === "report" || mode === "hide") && (
        <form className="mt-3 space-y-2" onSubmit={(e) => {
          e.preventDefault();
          if (text.trim().length < 3) return;
          if (mode === "report") act(() => connectApi.report(p.id, text.trim()), ar ? "أُرسل البلاغ إلى المشرفين." : fr ? "Signalement envoyé aux modérateur·rice·s." : "Report sent to the moderators.").then(close);
          else act(() => connectApi.setHidden(p.id, true, text.trim()), ar ? "أُخفي المنشور." : fr ? "Message masqué." : "Post hidden.").then(close);
        }}>
          <label className="block text-caption font-medium">{mode === "report" ? (ar ? "سبب البلاغ" : fr ? "Motif du signalement" : "Reason for reporting") : (ar ? "سبب الإخفاء (يُعرض للكاتب)" : fr ? "Motif du masquage (visible par l'auteur·e)" : "Reason for hiding (shown to the author)")}
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={mode === "report" ? 500 : 300} className="mt-1 block w-full rounded-md border border-line-strong px-3 py-2 text-small" /></label>
          <div className="flex gap-2"><Button size="sm" type="submit" disabled={busy || text.trim().length < 3}>{mode === "report" ? (ar ? "إرسال البلاغ" : fr ? "Envoyer le signalement" : "Send report") : (ar ? "إخفاء المنشور" : fr ? "Masquer le message" : "Hide the post")}</Button><Button size="sm" variant="ghost" type="button" onClick={close}>{ar ? "إلغاء" : fr ? "Annuler" : "Cancel"}</Button></div>
        </form>
      )}

      {canModerate && reports.length > 0 && (
        <div className="mt-3 rounded-md border border-status-warning/40 bg-status-warning/[0.05] p-3 text-caption">
          <p className="font-medium text-status-warning">{ar ? `البلاغات: ${reports.length}` : fr ? `${reports.length} signalement(s)` : `${reports.length} report(s)`}</p>
          <ul className="mt-1 list-disc ps-5 text-ink-secondary">{reports.map((r) => <li key={r.id}>{r.reason}</li>)}</ul>
          <button type="button" className="link mt-1" onClick={() => act(() => connectApi.resolveReports(p.id), ar ? "عولجت البلاغات." : fr ? "Signalements traités." : "Reports resolved.")}>{ar ? "وضع علامة «تمت المعالجة»" : fr ? "Marquer comme traités" : "Mark as resolved"}</button>
        </div>
      )}

      {mode === "view" && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {mine && <button type="button" className={btn("ghost", "sm")} onClick={() => { setText(p.body); setMode("edit"); }}><Pencil aria-hidden className="size-3.5" />{ar ? "تعديل" : fr ? "Modifier" : "Edit"}</button>}
          {mine && <button type="button" className={btn("ghost", "sm")} disabled={busy} onClick={() => confirm(ar ? "حذف هذا المنشور؟" : fr ? "Supprimer ce message ?" : "Delete this post?") && act(() => connectApi.deletePost(p.id), ar ? "حُذف المنشور." : fr ? "Message supprimé." : "Post deleted.")}><Trash2 aria-hidden className="size-3.5" />{ar ? "حذف" : fr ? "Supprimer" : "Delete"}</button>}
          {!mine && isMember && <button type="button" className={btn("ghost", "sm")} onClick={() => setMode("report")}><Flag aria-hidden className="size-3.5" />{ar ? "إبلاغ" : fr ? "Signaler" : "Report"}</button>}
          {canModerate && !p.hidden && <button type="button" className={btn("ghost", "sm")} onClick={() => setMode("hide")}><ShieldCheck aria-hidden className="size-3.5" />{ar ? "إخفاء" : fr ? "Masquer" : "Hide"}</button>}
          {canModerate && p.hidden && <button type="button" className={btn("ghost", "sm")} disabled={busy} onClick={() => act(() => connectApi.setHidden(p.id, false, null), ar ? "استُعيد المنشور." : fr ? "Message rétabli." : "Post restored.")}>{ar ? "استعادة" : fr ? "Rétablir" : "Restore"}</button>}
        </div>
      )}
    </li>
  );
}
