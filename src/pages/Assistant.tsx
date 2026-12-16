import { isLocale, type Locale } from "@/i18n/locale";
import { Fragment, useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpenText, GraduationCap, Lightbulb, MessageSquareQuote, Newspaper, Sparkles } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { pathFor } from "@/i18n/routes";
import { CONTENT_AVAILABLE } from "@/lib/content";
import { assistantApi, type AssistantError, type AssistantReply, type AssistantSource } from "@/lib/innovation";
import { useAuth } from "@/lib/auth";
import { Button, ButtonLink, EmptyState, Notice, PageHeader, Section, StatusPill, Tag } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";

const MAX = 600;
const KIND = {
  article: { icon: Newspaper, fr: "Article", en: "Article", ar: "مقال" },
  publication: { icon: BookOpenText, fr: "Document", en: "Document", ar: "وثيقة" },
  course: { icon: GraduationCap, fr: "Formation", en: "Course", ar: "دورة تدريبية" },
  opportunity: { icon: Lightbulb, fr: "Opportunité", en: "Opportunity", ar: "فرصة" },
} as const;

/** Link to the platform page of a cited source (articles live in their own language). */
const sourceHref = (s: AssistantSource, lang: Locale) => {
  if (s.kind === "article") return pathFor("news", isLocale(s.lang) ? s.lang : "fr", s.slug);
  if (s.kind === "publication") return pathFor("datalab", lang, s.slug);
  if (s.kind === "course") return pathFor("formation", lang, s.slug);
  return pathFor("innovation", lang, s.slug);
};

export default function Assistant() {
  const { to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const loc = useLocation();
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<AssistantReply | null>(null);
  const [error, setError] = useState<AssistantError | null>(null);
  const [inputErr, setInputErr] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const uid = auth.session?.user.id ?? null;
  useEffect(() => { if (uid && CONTENT_AVAILABLE) assistantApi.remaining().then(setRemaining); else setRemaining(null); }, [uid]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const question = q.trim();
    if (question.length < 3) return setInputErr(ar ? "اطرح سؤالًا من 3 أحرف على الأقل." : fr ? "Posez une question d'au moins 3 caractères." : "Ask a question of at least 3 characters.");
    if (question.length > MAX) return setInputErr(ar ? `يتجاوز السؤال ${MAX} حرفًا.` : fr ? `La question dépasse ${MAX} caractères.` : `The question exceeds ${MAX} characters.`);
    setInputErr(null); setBusy(true); setError(null); setReply(null); setAsked(question);
    const r = await assistantApi.ask(question, lang);
    setBusy(false);
    if (r.ok) { setReply(r.reply); if (r.reply.remaining != null) setRemaining(r.reply.remaining); }
    else { setError(r.error); if (r.error === "quota") setRemaining(0); }
  }

  const title = ar ? "مساعد الوثائق من AGAC" : fr ? "Assistant documentaire AGAC" : "AGAC document assistant";
  const lead = ar ? "اطرح سؤالًا: يجيب المساعد انطلاقًا من المحتوى المنشور على البنية التحتية فقط (الأخبار، المكتبة، الدورات، الفرص) ويذكر كل مصدر." : fr ? "Posez une question : l'assistant répond uniquement à partir des contenus publiés sur l'infrastructure (actualités, bibliothèque, formations, opportunités) et cite chaque source."
    : "Ask a question: the assistant answers only from content published on the infrastructure (news, library, courses, opportunities) and cites every source.";

  return (
    <>
      <Seo title={title} description={lead} />
      <PageHeader eyebrow={ar ? "مختبر البيانات · ذكاء اصطناعي مع المصادر" : fr ? "Data Lab · IA avec citations" : "Data Lab · AI with citations"} title={title} lead={lead}>
        <div className="flex flex-wrap gap-2 pt-2"><StatusPill status="preview" /><Tag>Phase 6</Tag></div>
      </PageHeader>
      <Section className="!pt-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
          <div className="min-w-0">
            {!CONTENT_AVAILABLE ? (
              <EmptyState icon={Sparkles} title={ar ? "المساعد غير متصل" : fr ? "Assistant non connecté" : "Assistant not connected"}>{ar ? "سيعمل المساعد حين يعمل خادم البنية التحتية ويُنشر وظيفته الآمنة." : fr ? "L'assistant fonctionnera lorsque le serveur de l'infrastructure sera en service et que la fonction sécurisée aura été déployée." : "The assistant will work once the infrastructure server is live and its secure function has been deployed."}</EmptyState>
            ) : !uid ? (
              <EmptyState icon={Sparkles} title={ar ? "يلزم تسجيل الدخول" : fr ? "Connexion requise" : "Sign-in required"}>
                {ar ? "المساعد مخصّص للأعضاء المسجّلين (مع حدّ يومي للأسئلة)." : fr ? "L'assistant est réservé aux membres connectés (avec une limite quotidienne de questions)." : "The assistant is for signed-in members (with a daily question limit)."}
                <div className="mt-4"><ButtonLink to={`${to("signin")}?next=${encodeURIComponent(loc.pathname)}`}>{ar ? "تسجيل الدخول" : fr ? "Se connecter" : "Sign in"}</ButtonLink></div>
              </EmptyState>
            ) : (
              <>
                <form onSubmit={submit} className="space-y-2 rounded-lg border hairline bg-surface-elevated p-5" aria-label={ar ? "اطرح سؤالًا" : fr ? "Poser une question" : "Ask a question"}>
                  <label className="block text-small font-medium">{ar ? "سؤالك" : fr ? "Votre question" : "Your question"}
                    <textarea rows={3} value={q} onChange={(e) => setQ(e.target.value)} maxLength={MAX + 50} aria-describedby="q-help q-count"
                      placeholder={ar ? "مثال: ما الدورات التي تتناول الحوكمة المناخية المحلية؟" : fr ? "Ex. : Quelles formations abordent la gouvernance climatique locale ?" : "E.g. Which courses cover local climate governance?"}
                      className="mt-1 block w-full rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-body" /></label>
                  {inputErr && <p role="alert" className="text-small text-status-error">{inputErr}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p id="q-help" className="text-caption text-ink-secondary"><span id="q-count">{q.length}/{MAX}</span>{remaining != null && <> · {ar ? `الأسئلة المتبقية خلال 24 ساعة: ${remaining}` : fr ? `${remaining} question(s) restante(s) sur 24 h` : `${remaining} question(s) left in 24 h`}</>}</p>
                    <Button type="submit" disabled={busy || remaining === 0} aria-busy={busy}>{busy ? (ar ? "جارٍ البحث في البنية التحتية…" : fr ? "Recherche dans l'infrastructure…" : "Searching the infrastructure…") : (ar ? "اسأل" : fr ? "Poser la question" : "Ask")}</Button>
                  </div>
                </form>

                <div aria-live="polite" aria-busy={busy} className="mt-8">
                  {asked && (busy || reply || error) && <p className="mb-3 text-small text-ink-secondary"><span className="font-medium text-ink">{ar ? "السؤال: " : fr ? "Question : " : "Question: "}</span>{asked}</p>}
                  {error && <ErrorBox error={error} />}
                  {reply && <ReplyView r={reply} />}
                </div>
              </>
            )}
          </div>

          <aside className="space-y-5" aria-label={ar ? "آلية العمل والحدود" : fr ? "Fonctionnement et limites" : "How it works and limits"}>
            <Notice tone="integrity" title={ar ? "كيف يجيب المساعد" : fr ? "Comment l'assistant répond" : "How the assistant answers"}>
              <ul className="list-disc space-y-1 ps-4">
                <li>{ar ? "يبحث أولًا في المحتوى المنشور على البنية التحتية، ولا يبحث أبدًا في المسودات." : fr ? "Il cherche d'abord dans les contenus publiés de l'infrastructure, jamais dans les brouillons." : "It first searches the infrastructure's published content, never in drafts."}</li>
                <li>{ar ? "إن لم يجد شيئًا ذا صلة، يقول ذلك بدل الإجابة من الذاكرة." : fr ? "S'il ne trouve rien de pertinent, il le dit, sans répondre de mémoire." : "If nothing relevant is found, it says so rather than answering from memory."}</li>
                <li>{ar ? "كل معلومة مرتبطة بمصدر مرقَّم يمكنك فتحه." : fr ? "Chaque affirmation renvoie à une source numérotée que vous pouvez ouvrir." : "Every statement links to a numbered source you can open."}</li>
              </ul>
            </Notice>
            <Notice tone="warning" title={ar ? "الحدود" : fr ? "Limites" : "Limits"}>
              {ar ? "قد تحتوي الإجابات المولَّدة بالذكاء الاصطناعي (Claude، من Anthropic) على أخطاء. تحقّق دائمًا من المصدر المذكور، ومن الصفحة الرسمية لأي فرصة. هذه ليست استشارة قانونية أو مالية." : fr ? "Réponses générées par IA (Claude, d'Anthropic) : elles peuvent contenir des erreurs. Vérifiez toujours la source citée, et la page officielle pour une opportunité. Ce n'est ni un avis juridique, ni un avis financier."
                : "AI-generated answers (Claude, by Anthropic) may contain errors. Always check the cited source, and the official page for an opportunity. This is not legal or financial advice."}
            </Notice>
            <Notice tone="info" title={ar ? "الخصوصية" : fr ? "Confidentialité" : "Privacy"}>
              {ar ? "لا تحفظ البنية التحتية أسئلتك ولا الإجابات؛ يُحتسب فقط عدد الأسئلة وكلفتها التقنية، من أجل الحد اليومي. يُرسَل سؤالك والمقتطفات المطابقة إلى Anthropic لتوليد الإجابة. لا تُدرج بيانات شخصية." : fr ? "Vos questions et les réponses ne sont pas enregistrées par l'infrastructure ; seuls le nombre de questions et leur coût technique sont comptés, pour la limite quotidienne. Votre question et les extraits trouvés sont transmis à Anthropic pour générer la réponse. N'y mettez pas de données personnelles."
                : "The infrastructure does not store your questions or the answers; only the number of questions and their technical cost are counted, for the daily limit. Your question and the matching excerpts are sent to Anthropic to generate the answer. Do not include personal data."}
            </Notice>
          </aside>
        </div>
      </Section>
    </>
  );
}

function ErrorBox({ error }: { error: AssistantError }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const text: Record<AssistantError, [string, string, string]> = {
    quota: ["Vous avez atteint la limite de questions pour les dernières 24 heures. Réessayez plus tard.", "You have reached the question limit for the last 24 hours. Try again later.", "لقد بلغت حد الأسئلة خلال الـ 24 ساعة الماضية. أعد المحاولة لاحقًا."],
    not_configured: ["L'assistant n'est pas encore activé sur ce serveur.", "The assistant is not enabled on this server yet.", "المساعد غير مفعّل على هذا الخادم بعد."],
    busy: ["Le service est très sollicité. Réessayez dans un instant.", "The service is busy. Try again in a moment.", "الخدمة مشغولة جدًا. أعد المحاولة بعد لحظة."],
    upstream: ["Le service de génération n'a pas répondu. Réessayez dans un instant.", "The generation service did not respond. Try again in a moment.", "لم تستجب خدمة التوليد. أعد المحاولة بعد لحظة."],
    sign_in_required: ["Votre session a expiré. Reconnectez-vous.", "Your session has expired. Please sign in again.", "انتهت جلستك. سجّل الدخول من جديد."],
    invalid: ["Cette question n'a pas pu être traitée. Reformulez-la.", "This question could not be processed. Please rephrase it.", "تعذّرت معالجة هذا السؤال. أعد صياغته."],
    network: ["Connexion impossible. Vérifiez votre réseau et réessayez.", "Could not connect. Check your network and try again.", "تعذّر الاتصال. تحقّق من شبكتك وأعد المحاولة."],
  };
  return <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-4 text-small text-status-error">{text[error][ar ? 2 : fr ? 0 : 1]}</div>;
}

function ReplyView({ r }: { r: AssistantReply }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  if (r.status === "no_sources") return (
    <EmptyState icon={MessageSquareQuote} title={ar ? "لا يوجد محتوى منشور يجيب عن هذا السؤال" : fr ? "Aucun contenu publié ne répond à cette question" : "No published content answers this question"}>
      {ar ? "لا يجيب المساعد من المعارف العامة. جرّب كلمات مفتاحية أخرى، أو تصفّح المكتبة والدورات." : fr ? "L'assistant ne répond pas à partir de connaissances générales. Essayez d'autres mots-clés, ou parcourez la bibliothèque et les formations." : "The assistant does not answer from general knowledge. Try other keywords, or browse the library and courses."}
    </EmptyState>
  );
  if (r.status !== "answered") return (
    <Notice tone="warning" title={ar ? "لا توجد إجابة موثوقة" : fr ? "Pas de réponse fiable" : "No reliable answer"}>{ar ? "تعذّر على المساعد تقديم إجابة تدعمها المصادر. أعد صياغة السؤال." : fr ? "L'assistant n'a pas pu formuler de réponse appuyée sur les sources. Reformulez la question." : "The assistant could not produce an answer supported by the sources. Please rephrase the question."}</Notice>
  );
  const uncited = !r.sources.length;
  return (
    <article className="rounded-lg border hairline bg-surface-elevated p-5" aria-labelledby="answer-h">
      <h2 id="answer-h" className="mb-3 text-h3">{ar ? "الإجابة" : fr ? "Réponse" : "Answer"}</h2>
      <p className="whitespace-pre-line text-body">
        {r.segments.map((s, i) => (
          <Fragment key={i}>{s.text}{s.cites.map((n) => (
            <sup key={n} className="ms-0.5"><a href={`#source-${n}`} className="link text-caption" aria-label={ar ? `المصدر ${n}` : fr ? `Source ${n}` : `Source ${n}`}>[{n}]</a></sup>
          ))}</Fragment>
        ))}
      </p>
      {uncited ? (
        <p className="mt-4 text-small text-status-warning">{ar ? "لا تذكر هذه الإجابة أي مصدر: تعامل معها بحذر." : fr ? "Cette réponse ne cite aucune source : considérez-la avec prudence." : "This answer cites no source: treat it with caution."}</p>
      ) : (
        <>
          <h3 className="mb-2 mt-6 text-small font-semibold uppercase tracking-wide text-ink-secondary">{ar ? "المصادر المذكورة" : fr ? "Sources citées" : "Cited sources"}</h3>
          <ol className="space-y-2">
            {r.sources.map((s) => {
              const K = KIND[s.kind];
              return (
                <li key={s.n} id={`source-${s.n}`} className="flex items-start gap-2 text-small">
                  <span className="w-6 shrink-0 font-mono text-caption text-ink-secondary">[{s.n}]</span>
                  <K.icon aria-hidden className="mt-0.5 size-4 shrink-0 text-moss-ink" />
                  <span><Link to={sourceHref(s, lang)} className="link" lang={isLocale(s.lang) ? s.lang : undefined}>{s.title}</Link> <span className="text-caption text-ink-secondary">· {K[lang]}</span></span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </article>
  );
}
