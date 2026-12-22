import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, GraduationCap, HandHeart, ShieldCheck, Users } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { intlLocale, type L, type Locale } from "@/i18n/locale";
import { CONTENT_AVAILABLE, useAsync } from "@/lib/content";
import { useAuth } from "@/lib/auth";
import { alumniApi, hasContactDetails, type AlumniMember, type MentorEntry, type MentorProfile, type Mentorship, type MentorshipStatus, type PolicyKind, type ProgrammePolicy } from "@/lib/alumni";
import { LANG_NAME, THEMES, labelOf } from "@/content/library";
import { Button, EmptyState, Notice, Tag } from "@/components/ui";
import { ListSkeleton, LoadError } from "@/pages/News";

export const tx = (lang: Locale, fr: string, en: string, ar: string) => (lang === "ar" ? ar : lang === "fr" ? fr : en);
export const fmtDay = (iso: string, lang: Locale) => new Intl.DateTimeFormat(intlLocale(lang), { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso.slice(0, 10) + "T00:00:00Z"));

export const POLICY_KIND: Record<PolicyKind, L> = {
  alumni_consent: { fr: "Politique de consentement du réseau des anciens", en: "Alumni network consent policy", ar: "سياسة الموافقة الخاصة بشبكة الخريجين" },
  child_protection: { fr: "Politique de protection de l'enfance et de sauvegarde", en: "Child-protection and safeguarding policy", ar: "سياسة حماية الطفل والصون" },
};
export const MENTORSHIP_STATUS: Record<MentorshipStatus, L> = {
  pending: { fr: "En attente de réponse", en: "Awaiting reply", ar: "في انتظار الرد" },
  accepted: { fr: "Acceptée", en: "Accepted", ar: "مقبول" },
  declined: { fr: "Déclinée", en: "Declined", ar: "مرفوض" },
  withdrawn: { fr: "Retirée", en: "Withdrawn", ar: "مسحوب" },
  closed: { fr: "Terminée", en: "Closed", ar: "منتهٍ" },
};
const KINDS: PolicyKind[] = ["alumni_consent", "child_protection"];
export const EDITIONS = ["2025"];

/** Turns the database refusals into plain sentences. */
export function alumniError(e: unknown, lang: Locale) {
  const m = e instanceof Error ? e.message : String(e);
  if (/programme is not open/i.test(m)) return tx(lang, "Le réseau n'est pas encore ouvert : les deux politiques doivent d'abord être validées.", "The network is not open yet: both policies must be validated first.", "الشبكة غير مفتوحة بعد: يجب أولًا المصادقة على السياستين.");
  if (/not available/i.test(m)) return tx(lang, "Ce mentor n'est pas disponible pour le moment.", "This mentor is not available at the moment.", "هذا المرشد غير متاح حاليًا.");
  if (/three pending/i.test(m)) return tx(lang, "Vous avez déjà trois demandes en attente.", "You already have three pending requests.", "لديك بالفعل ثلاثة طلبات قيد الانتظار.");
  if (/mentoring place/i.test(m)) return tx(lang, "Plus de place disponible : terminez un accompagnement ou augmentez votre capacité.", "No place left: close a mentorship or raise your capacity.", "لا توجد أماكن متاحة: أنهِ إرشادًا أو ارفع قدرتك الاستيعابية.");
  if (/duplicate key|unique/i.test(m)) return tx(lang, "Une demande est déjà en cours avec ce mentor.", "A request is already open with this mentor.", "يوجد طلب قائم بالفعل مع هذا المرشد.");
  if (/check constraint/i.test(m)) return tx(lang, "Le texte est trop court, trop long ou contient des coordonnées.", "The text is too short, too long or contains contact details.", "النص قصير جدًا أو طويل جدًا أو يتضمّن بيانات اتصال.");
  return tx(lang, "L'opération a échoué : ", "The operation failed: ", "فشلت العملية: ") + m;
}

const RULES: L[] = [
  { fr: "Le réseau ouvre lorsque ISEC CHAD a validé ses deux politiques. Avant cela, aucune donnée personnelle n'est collectée.", en: "The network opens once ISEC CHAD has validated its two policies. Until then, no personal data is collected.", ar: "تُفتح الشبكة حين تصادق ISEC CHAD على سياستيها. وقبل ذلك لا تُجمع أي بيانات شخصية." },
  { fr: "Le statut d'ancien ou d'ancienne est confirmé par l'équipe AGAC, jamais auto-déclaré.", en: "Alumni status is confirmed by the AGAC team, never self-declared.", ar: "يؤكّد فريق AGAC صفة الخرّيج، ولا تُمنح بالتصريح الذاتي أبدًا." },
  { fr: "Vous n'apparaissez dans la liste que si vous l'acceptez, et vous pouvez retirer votre accord à tout moment. Une nouvelle version de la politique demande un nouvel accord.", en: "You appear in the list only if you agree, and you can withdraw at any time. A new version of the policy requires a new agreement.", ar: "لا تظهر في القائمة إلا بموافقتك، ويمكنك سحبها في أي وقت. وتتطلّب كل نسخة جديدة من السياسة موافقة جديدة." },
  { fr: "Cette première version est réservée aux personnes de 18 ans ou plus.", en: "This first version is open to people aged 18 or over only.", ar: "هذه النسخة الأولى مخصّصة لمن بلغوا 18 عامًا أو أكثر فقط." },
  { fr: "Chaque mentor est approuvé par l'équipe et s'engage à respecter la politique de protection en vigueur.", en: "Each mentor is approved by the team and commits to the safeguarding policy in force.", ar: "يوافق الفريق على كل مرشد، ويلتزم المرشد بسياسة الحماية السارية." },
  { fr: "Les listes sont réservées aux membres connectés. Aucune adresse e-mail ni aucun numéro de téléphone n'est affiché ou échangé : l'équipe AGAC fait la mise en relation.", en: "The lists are for signed-in members only. No e-mail address or phone number is shown or exchanged: the AGAC team makes the introduction.", ar: "القوائم مخصّصة للأعضاء المسجّلين. لا يُعرض أو يُتبادل أي بريد إلكتروني أو رقم هاتف، ويتولّى فريق AGAC التعارف." },
  { fr: "Tout problème peut être signalé. Seuls les administrateurs lisent les signalements.", en: "Any concern can be reported. Only administrators read reports.", ar: "يمكن الإبلاغ عن أي مشكلة، ولا يطّلع على البلاغات إلا المسؤولون." },
];

function PolicyState({ kind, policy }: { kind: PolicyKind; policy?: ProgrammePolicy }) {
  const { t, lang } = useLocale();
  return (
    <li data-policy={kind} className="rounded-lg border hairline bg-surface-elevated p-4">
      <p className="text-small font-semibold">{t(POLICY_KIND[kind])}</p>
      {policy ? (
        <p className="mt-1 text-small text-ink-secondary">
          <span className="font-medium text-forest">{tx(lang, "En vigueur", "In force", "سارية")}</span>{" · "}
          {tx(lang, `version ${policy.version}, validée par ${policy.validated_by} le ${fmtDay(policy.validated_on, lang)}`, `version ${policy.version}, validated by ${policy.validated_by} on ${fmtDay(policy.validated_on, lang)}`, `النسخة ${policy.version}، صادقت عليها ${policy.validated_by} في ${fmtDay(policy.validated_on, lang)}`)}{" · "}
          <a href={policy.document_url} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1">{tx(lang, "Lire le document", "Read the document", "قراءة الوثيقة")}<ExternalLink aria-hidden className="size-3.5" /></a>
        </p>
      ) : (
        <p className="mt-1 text-small text-ink-secondary">{tx(lang, "En attente de validation par ISEC CHAD.", "Awaiting validation by ISEC CHAD.", "في انتظار مصادقة ISEC CHAD.")}</p>
      )}
    </li>
  );
}

/** The policies in force today, by kind. */
export function inForce(policies: ProgrammePolicy[], today = new Date().toISOString().slice(0, 10)) {
  const out: Partial<Record<PolicyKind, ProgrammePolicy>> = {};
  for (const p of policies) {
    if (p.validated_on > today || (p.retired_on && p.retired_on <= today)) continue;
    const cur = out[p.kind];
    if (!cur || p.validated_on > cur.validated_on) out[p.kind] = p;
  }
  return out;
}

/** AGAC Connect: the alumni network and mentoring, closed until both policies are validated. */
export function AlumniMentoringSection() {
  const { to, lang } = useLocale();
  const auth = useAuth();
  const uid = auth.session?.user.id ?? null;
  const pol = useAsync(() => Promise.all([alumniApi.status(), alumniApi.policies()]), []);
  const open = pol.status === "ready" && pol.data![0].open;
  const current = pol.status === "ready" ? inForce(pol.data![1]) : {};

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr]">
      <div>
        <h3 className="mb-4 text-h3">{tx(lang, "Les règles du réseau", "The network's rules", "قواعد الشبكة")}</h3>
        <ul className="space-y-3" data-alumni-rules>
          {RULES.map((r, i) => (
            <li key={i} className="flex gap-3 text-small"><ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-moss-ink" /><span>{r[lang]}</span></li>
          ))}
        </ul>
      </div>
      <div className="min-w-0 space-y-6">
        {!CONTENT_AVAILABLE ? (
          <EmptyState icon={Users} title={tx(lang, "Réseau des anciens non connecté", "Alumni network not connected", "شبكة الخريجين غير متصلة")}>
            {tx(lang, "Le réseau s'affichera lorsque le serveur sera en service et que les deux politiques auront été validées. Aucun profil fictif n'est présenté.", "The network will appear once the server is live and both policies have been validated. No placeholder profiles are shown.", "ستظهر الشبكة حين يعمل الخادم وتُعتمد السياستان. لا تُعرض أي ملفات وهمية.")}
          </EmptyState>
        ) : pol.status === "loading" ? <ListSkeleton rows={2} />
          : pol.status === "error" ? <LoadError error={pol.error} onRetry={pol.reload} />
          : (
            <>
              {!open && (
                <Notice tone="info" title={tx(lang, "Ouverture après validation des politiques", "Opens once the policies are validated", "يُفتح بعد المصادقة على السياستين")}>
                  {tx(lang, "Le réseau des anciens et le mentorat ouvriront lorsque ISEC CHAD aura validé les deux documents ci-dessous. Aucune inscription n'est possible d'ici là.", "The alumni network and mentoring will open once ISEC CHAD has validated the two documents below. No sign-up is possible until then.", "ستُفتح شبكة الخريجين والإرشاد حين تصادق ISEC CHAD على الوثيقتين أدناه. ولا يمكن التسجيل قبل ذلك.")}
                </Notice>
              )}
              <ul className="space-y-3" aria-label={tx(lang, "Politiques requises", "Required policies", "السياسات المطلوبة")}>
                {KINDS.map((k) => <PolicyState key={k} kind={k} policy={current[k]} />)}
              </ul>
              {open && !uid && (
                <p className="text-small">{tx(lang, "Les anciens et les mentors sont visibles par les membres connectés. ", "Alumni and mentors are visible to signed-in members. ", "يظهر الخريجون والمرشدون للأعضاء المسجّلين. ")}
                  <Link to={to("signin")} className="link">{tx(lang, "Se connecter", "Sign in", "تسجيل الدخول")}</Link></p>
              )}
              {open && uid && <Directories />}
            </>
          )}
      </div>
    </div>
  );
}

function Directories() {
  const { to, lang } = useLocale();
  const dirs = useAsync(() => Promise.all([alumniApi.alumniDirectory(), alumniApi.mentorDirectory()]), []);
  // Keep the lists on screen while they refresh, so a confirmation is not lost.
  if (!dirs.data && dirs.status === "loading") return <ListSkeleton rows={2} />;
  if (dirs.status === "error") return <LoadError error={dirs.error} onRetry={dirs.reload} />;
  const [alumni, mentors] = dirs.data ?? [[], []];
  return (
    <div className="space-y-8">
      <div data-alumni-list>
        <h3 className="mb-3 text-h3">{tx(lang, "Anciens et anciennes", "Alumni", "الخريجون")}</h3>
        {alumni.length === 0
          ? <p className="text-small text-ink-secondary">{tx(lang, "Aucun ancien ou ancienne n'a encore choisi d'apparaître.", "No alumni have chosen to appear yet.", "لم يختر أي خرّيج الظهور بعد.")}</p>
          : <ul className="grid gap-3 sm:grid-cols-2">{alumni.map((a) => (
              <li key={a.id} className="rounded-lg border hairline bg-surface-elevated p-4">
                <p className="font-semibold">{a.display_name}</p>
                {a.headline && <p className="text-small text-ink-secondary">{a.headline}</p>}
                {a.organisation && <p className="text-caption text-ink-secondary">{a.organisation}</p>}
                <p className="mt-2"><Tag><GraduationCap aria-hidden className="me-1 inline size-3.5" />{tx(lang, `Promotion ${a.edition_id}`, `Class of ${a.edition_id}`, `دفعة ${a.edition_id}`)}</Tag></p>
              </li>))}
            </ul>}
      </div>
      <div data-mentor-list>
        <h3 className="mb-3 text-h3">{tx(lang, "Mentors", "Mentors", "المرشدون")}</h3>
        {mentors.length === 0
          ? <p className="text-small text-ink-secondary">{tx(lang, "Aucun mentor approuvé pour le moment.", "No approved mentors yet.", "لا يوجد مرشدون معتمدون حاليًا.")}</p>
          : <ul className="space-y-3">{mentors.map((m) => <MentorCard key={m.id} m={m} onSent={dirs.reload} />)}</ul>}
        <p className="mt-3 text-caption text-ink-secondary">{tx(lang, "Vous souhaitez accompagner d'autres membres ? ", "Would you like to mentor other members? ", "هل ترغب في إرشاد أعضاء آخرين؟ ")}<Link to={to("workspace")} className="link">{tx(lang, "Proposer un mentorat depuis Mon espace", "Offer mentoring from My workspace", "اقترح الإرشاد من «مساحتي»")}</Link></p>
      </div>
    </div>
  );
}

function MentorCard({ m, onSent }: { m: MentorEntry; onSent: () => void }) {
  const { lang } = useLocale();
  const [openForm, setOpenForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [adult, setAdult] = useState(false);
  const [state, setState] = useState<{ kind: "idle" | "busy" | "sent" } | { kind: "error"; text: string }>({ kind: "idle" });
  const id = `mentor-${m.id}`;
  async function submit(e: FormEvent) {
    e.preventDefault();
    const text = msg.trim();
    if (text.length < 20 || text.length > 800) return setState({ kind: "error", text: tx(lang, "Le message doit contenir entre 20 et 800 caractères.", "The message must be 20 to 800 characters long.", "يجب أن تتراوح الرسالة بين 20 و800 حرف.") });
    if (hasContactDetails(text)) return setState({ kind: "error", text: tx(lang, "N'indiquez ni adresse e-mail ni numéro de téléphone : l'équipe AGAC fait la mise en relation.", "Do not include an e-mail address or phone number: the AGAC team makes the introduction.", "لا تذكر بريدًا إلكترونيًا ولا رقم هاتف، فريق AGAC يتولّى التعارف.") });
    if (!adult) return setState({ kind: "error", text: tx(lang, "Confirmez que vous avez 18 ans ou plus.", "Confirm that you are 18 or over.", "أكّد أنك بلغت 18 عامًا أو أكثر.") });
    setState({ kind: "busy" });
    try { await alumniApi.requestMentoring(m.id, text); setState({ kind: "sent" }); setMsg(""); onSent(); }
    catch (err) { setState({ kind: "error", text: alumniError(err, lang) }); }
  }
  return (
    <li data-mentor={m.id} className="rounded-lg border hairline bg-surface-elevated p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{m.display_name}</p>
          {m.alumni_edition && <p className="text-caption text-ink-secondary">{tx(lang, `Promotion ${m.alumni_edition}`, `Class of ${m.alumni_edition}`, `دفعة ${m.alumni_edition}`)}</p>}
        </div>
        <Tag tone={m.open_slots > 0 ? "vegetation" : "neutral"}>{m.open_slots > 0 ? tx(lang, `${m.open_slots} place(s) libre(s)`, `${m.open_slots} open place(s)`, `${m.open_slots} مكان (أماكن) متاحة`) : tx(lang, "Complet", "Full", "مكتمل")}</Tag>
      </div>
      <p className="mt-2 text-small">{m.statement}</p>
      <p className="mt-2 text-caption text-ink-secondary">{tx(lang, "Thèmes : ", "Topics: ", "المواضيع: ")}{m.topics.map((x) => labelOf(THEMES, x, lang)).join(", ")}{" · "}{tx(lang, "Langues : ", "Languages: ", "اللغات: ")}{m.languages.map((x) => labelOf(LANG_NAME, x, lang)).join(", ")}</p>
      {state.kind === "sent"
        ? <p role="status" className="mt-3 text-small font-medium text-forest">{tx(lang, "Demande envoyée. Le mentor vous répondra depuis son espace.", "Request sent. The mentor will reply from their workspace.", "أُرسل الطلب. سيرد المرشد من مساحته.")}</p>
        : m.open_slots > 0 && (!openForm
          ? <Button variant="secondary" size="sm" className="mt-3" onClick={() => setOpenForm(true)}><HandHeart aria-hidden className="size-4" />{tx(lang, "Demander un mentorat", "Request mentoring", "طلب الإرشاد")}<span className="sr-only"> {m.display_name}</span></Button>
          : (
            <form id={id} aria-label={tx(lang, `Demande de mentorat à ${m.display_name}`, `Mentoring request to ${m.display_name}`, `طلب إرشاد إلى ${m.display_name}`)} onSubmit={submit} noValidate className="mt-3 space-y-3 border-t hairline pt-3">
              {state.kind === "error" && <p role="alert" className="text-small text-status-error">{state.text}</p>}
              <label className="block text-small font-medium">{tx(lang, "Votre message (20 à 800 caractères)", "Your message (20 to 800 characters)", "رسالتك (من 20 إلى 800 حرف)")}
                <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} maxLength={800} className="mt-1.5 block w-full rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-small" /></label>
              <p className="text-caption text-ink-secondary">{tx(lang, "Présentez votre projet et ce que vous attendez. N'indiquez aucune coordonnée.", "Describe your project and what you hope for. Do not include contact details.", "عرّف بمشروعك وبما تتوقعه، ولا تذكر أي بيانات اتصال.")}</p>
              <label className="flex items-start gap-2 text-small"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 accent-canopy" /><span>{tx(lang, "J'ai 18 ans ou plus.", "I am 18 or over.", "عمري 18 عامًا أو أكثر.")}</span></label>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="sm" disabled={state.kind === "busy"} aria-busy={state.kind === "busy"}>{tx(lang, "Envoyer la demande", "Send the request", "إرسال الطلب")}</Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => { setOpenForm(false); setState({ kind: "idle" }); }}>{tx(lang, "Annuler", "Cancel", "إلغاء")}</Button>
              </div>
            </form>
          ))}
    </li>
  );
}

// ---------------------------------------------------------------------------------------------
/** "My workspace": the member's alumni status, mentoring offer and mentorships. */
export function MyAlumni() {
  const { lang } = useLocale();
  const auth = useAuth();
  const uid = auth.session?.user.id;
  const data = useAsync(async () => {
    const [status, policies] = await Promise.all([alumniApi.status(), alumniApi.policies()]);
    if (!status.open || !uid) return { status, policies, me: null as AlumniMember | null, mentor: null as MentorProfile | null, mentorships: [] as Mentorship[] };
    const [me, mentor, mentorships] = await Promise.all([alumniApi.myAlumni(uid), alumniApi.myMentor(uid), alumniApi.mentorships()]);
    return { status, policies, me, mentor, mentorships };
  }, [uid]);
  const title = tx(lang, "Anciens et mentorat", "Alumni and mentoring", "الخريجون والإرشاد");
  if (!CONTENT_AVAILABLE || !uid) return null;
  return (
    <div data-my-alumni>
      <h2 className="mb-4 text-h3">{title}</h2>
      {!data.data && data.status === "loading" ? <p className="text-small text-ink-secondary">{tx(lang, "Chargement…", "Loading…", "جارٍ التحميل…")}</p>
        : data.status === "error" || !data.data ? <p role="alert" className="text-small text-status-error">{tx(lang, "Impossible de charger cette section.", "Could not load this section.", "تعذّر تحميل هذا القسم.")}</p>
        : !data.data!.status.open
          ? <p className="text-small text-ink-secondary">{tx(lang, "Le réseau des anciens ouvrira lorsque ISEC CHAD aura validé sa politique de consentement et sa politique de protection de l'enfance.", "The alumni network will open once ISEC CHAD has validated its consent policy and its child-protection policy.", "ستُفتح شبكة الخريجين حين تصادق ISEC CHAD على سياسة الموافقة وسياسة حماية الطفل.")}</p>
          : <div className="space-y-5">
              <AlumniBlock uid={uid} me={data.data!.me} consentPolicy={inForce(data.data!.policies).alumni_consent} onChange={data.reload} />
              <MentorBlock uid={uid} mentor={data.data!.mentor} safeguarding={inForce(data.data!.policies).child_protection} onChange={data.reload} />
              <MentorshipsBlock rows={data.data!.mentorships} onChange={data.reload} />
              <ReportBlock />
            </div>}
    </div>
  );
}

const box = "space-y-3 rounded-lg border hairline bg-surface-elevated p-4";
function Flash({ text, error }: { text: string | null; error?: boolean }) {
  return <div role={error ? "alert" : "status"} aria-live="polite" className={`text-small ${error ? "text-status-error" : "font-medium text-forest"}`}>{text}</div>;
}

function AlumniBlock({ uid, me, consentPolicy, onChange }: { uid: string; me: AlumniMember | null; consentPolicy?: ProgrammePolicy; onChange: () => void }) {
  const { lang } = useLocale();
  const [edition, setEdition] = useState(EDITIONS[0]);
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const run = async (fn: () => Promise<void>, ok: string) => { try { await fn(); setMsg({ text: ok }); onChange(); } catch (e) { setMsg({ text: alumniError(e, lang), error: true }); } };
  const policyLink = consentPolicy && <a href={consentPolicy.document_url} target="_blank" rel="noopener noreferrer" className="link">{tx(lang, `politique de consentement (version ${consentPolicy.version})`, `consent policy (version ${consentPolicy.version})`, `سياسة الموافقة (النسخة ${consentPolicy.version})`)}</a>;
  const consentCurrent = !!me?.consent_listing && me.consent_policy_id === consentPolicy?.id;

  if (!me) {
    return (
      <form className={box} noValidate onSubmit={(e) => { e.preventDefault(); if (!adult) return setMsg({ text: tx(lang, "Confirmez que vous avez 18 ans ou plus.", "Confirm that you are 18 or over.", "أكّد أنك بلغت 18 عامًا أو أكثر."), error: true }); run(() => alumniApi.requestAlumni(edition, consent), tx(lang, "Demande envoyée. L'équipe AGAC confirmera votre participation.", "Request sent. The AGAC team will confirm your participation.", "أُرسل الطلب. سيؤكّد فريق AGAC مشاركتك.")); }}>
        <h3 className="font-semibold">{tx(lang, "Rejoindre le réseau des anciens", "Join the alumni network", "الانضمام إلى شبكة الخريجين")}</h3>
        <p className="text-small text-ink-secondary">{tx(lang, "Pour les personnes qui ont participé à une édition de l'Académie. L'équipe vérifie votre participation avant de confirmer.", "For people who took part in an edition of the Academy. The team checks your participation before confirming.", "للأشخاص الذين شاركوا في إحدى دورات الأكاديمية. يتحقق الفريق من مشاركتك قبل التأكيد.")}</p>
        {msg && <Flash text={msg.text} error={msg.error} />}
        <label className="block text-small font-medium">{tx(lang, "Édition", "Edition", "الدورة")}
          <select value={edition} onChange={(e) => setEdition(e.target.value)} className="mt-1.5 block h-10 rounded-md border border-line-strong bg-surface-elevated px-2 text-small">{EDITIONS.map((y) => <option key={y} value={y}>AGAC {y}</option>)}</select></label>
        <label className="flex items-start gap-2 text-small"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 accent-canopy" /><span>{tx(lang, "J'ai 18 ans ou plus.", "I am 18 or over.", "عمري 18 عامًا أو أكثر.")}</span></label>
        <label className="flex items-start gap-2 text-small"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 accent-canopy" />
          <span>{tx(lang, "J'accepte d'apparaître dans la liste des anciens, visible par les membres connectés (nom affiché, titre, organisation, édition), selon la ", "I agree to appear in the alumni list, visible to signed-in members (display name, headline, organisation, edition), under the ", "أوافق على الظهور في قائمة الخريجين المرئية للأعضاء المسجّلين (الاسم المعروض، العنوان المهني، المنظمة، الدورة)، وفق ")}{policyLink}{tx(lang, ". Facultatif.", ". Optional.", ". اختياري.")}</span></label>
        <Button type="submit" size="sm">{tx(lang, "Envoyer ma demande", "Send my request", "إرسال طلبي")}</Button>
      </form>
    );
  }
  return (
    <div className={box}>
      <h3 className="font-semibold">{tx(lang, "Réseau des anciens", "Alumni network", "شبكة الخريجين")}</h3>
      {msg && <Flash text={msg.text} error={msg.error} />}
      <p className="text-small" data-alumni-status={me.status}>
        {me.status === "requested" ? tx(lang, `Demande pour AGAC ${me.edition_id} en attente de confirmation par l'équipe.`, `Request for AGAC ${me.edition_id} awaiting confirmation by the team.`, `طلب AGAC ${me.edition_id} في انتظار تأكيد الفريق.`)
          : me.status === "confirmed" ? tx(lang, `Participation à AGAC ${me.edition_id} confirmée.`, `Participation in AGAC ${me.edition_id} confirmed.`, `تأكّدت المشاركة في AGAC ${me.edition_id}.`)
          : tx(lang, "Votre demande n'a pas été confirmée. Contactez l'équipe si vous pensez qu'il s'agit d'une erreur.", "Your request was not confirmed. Contact the team if you think this is a mistake.", "لم يُؤكَّد طلبك. تواصل مع الفريق إن كنت ترى أن في ذلك خطأ.")}
      </p>
      <p className="text-small text-ink-secondary">
        {consentCurrent ? tx(lang, "Vous avez accepté d'apparaître dans la liste des anciens.", "You agreed to appear in the alumni list.", "وافقت على الظهور في قائمة الخريجين.")
          : me.consent_listing ? tx(lang, "La politique de consentement a changé : votre accord doit être renouvelé pour rester dans la liste.", "The consent policy has changed: renew your agreement to stay in the list.", "تغيّرت سياسة الموافقة: جدّد موافقتك للبقاء في القائمة.")
          : tx(lang, "Vous n'apparaissez pas dans la liste des anciens.", "You do not appear in the alumni list.", "أنت لا تظهر في قائمة الخريجين.")}
      </p>
      <div className="flex flex-wrap gap-2">
        {consentCurrent
          ? <Button size="sm" variant="secondary" onClick={() => run(() => alumniApi.setConsent(uid, false), tx(lang, "Accord retiré.", "Agreement withdrawn.", "سُحبت الموافقة."))}>{tx(lang, "Retirer mon accord", "Withdraw my agreement", "سحب موافقتي")}</Button>
          : <Button size="sm" variant="secondary" onClick={() => run(async () => { if (me.consent_listing) await alumniApi.setConsent(uid, false); await alumniApi.setConsent(uid, true); }, tx(lang, "Accord enregistré.", "Agreement recorded.", "سُجّلت الموافقة."))}>{tx(lang, "Accepter d'apparaître dans la liste", "Agree to appear in the list", "الموافقة على الظهور في القائمة")}</Button>}
        <Button size="sm" variant="ghost" onClick={() => confirm(tx(lang, "Quitter le réseau des anciens ? Votre demande et votre accord seront supprimés.", "Leave the alumni network? Your request and agreement will be deleted.", "مغادرة شبكة الخريجين؟ سيُحذف طلبك وموافقتك.")) && run(() => alumniApi.leaveAlumni(uid), tx(lang, "Vous avez quitté le réseau.", "You left the network.", "غادرت الشبكة."))}>{tx(lang, "Quitter le réseau", "Leave the network", "مغادرة الشبكة")}</Button>
      </div>
      {!consentCurrent && consentPolicy && <p className="text-caption text-ink-secondary">{tx(lang, "Accord donné selon la ", "Agreement given under the ", "تُمنح الموافقة وفق ")}{policyLink}.</p>}
    </div>
  );
}

function MentorBlock({ uid, mentor, safeguarding, onChange }: { uid: string; mentor: MentorProfile | null; safeguarding?: ProgrammePolicy; onChange: () => void }) {
  const { lang } = useLocale();
  const [editing, setEditing] = useState(false);
  const [topics, setTopics] = useState<string[]>(mentor?.topics ?? []);
  const [languages, setLanguages] = useState<string[]>(mentor?.languages ?? []);
  const [statement, setStatement] = useState(mentor?.statement ?? "");
  const [capacity, setCapacity] = useState(mentor?.capacity ?? 1);
  const [adult, setAdult] = useState(!!mentor);
  const [commit, setCommit] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const flip = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const chip = (on: boolean) => `rounded-full border px-2.5 py-1 text-caption ${on ? "border-canopy bg-canopy text-ivory" : "border-line-strong/60 bg-surface-elevated"}`;
  const err = (text: string) => setMsg({ text, error: true });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const s = statement.trim();
    if (topics.length < 1 || topics.length > 8) return err(tx(lang, "Choisissez entre 1 et 8 thèmes.", "Choose 1 to 8 topics.", "اختر من 1 إلى 8 مواضيع."));
    if (languages.length < 1) return err(tx(lang, "Choisissez au moins une langue.", "Choose at least one language.", "اختر لغة واحدة على الأقل."));
    if (s.length < 20 || s.length > 600) return err(tx(lang, "La présentation doit contenir entre 20 et 600 caractères.", "The statement must be 20 to 600 characters long.", "يجب أن يتراوح التعريف بين 20 و600 حرف."));
    if (hasContactDetails(s)) return err(tx(lang, "N'indiquez ni adresse e-mail ni numéro de téléphone.", "Do not include an e-mail address or phone number.", "لا تذكر بريدًا إلكترونيًا ولا رقم هاتف."));
    if (!adult) return err(tx(lang, "Confirmez que vous avez 18 ans ou plus.", "Confirm that you are 18 or over.", "أكّد أنك بلغت 18 عامًا أو أكثر."));
    if (!commit) return err(tx(lang, "Engagez-vous à respecter la politique de protection pour continuer.", "Commit to the safeguarding policy to continue.", "التزم بسياسة الحماية للمتابعة."));
    try {
      await alumniApi.saveMentor(uid, { topics, languages, statement: s, capacity }, !!mentor);
      setMsg({ text: mentor ? tx(lang, "Offre mise à jour. Elle sera revue par l'équipe.", "Offer updated. The team will review it.", "حُدّث العرض، وسيراجعه الفريق.") : tx(lang, "Offre envoyée. L'équipe l'examinera avant publication.", "Offer sent. The team will review it before listing.", "أُرسل العرض، وسيراجعه الفريق قبل إدراجه.") });
      setEditing(false); onChange();
    } catch (x) { err(alumniError(x, lang)); }
  }

  const statusText = mentor && ({
    pending: tx(lang, "Offre en attente d'approbation par l'équipe.", "Offer awaiting approval by the team.", "العرض في انتظار موافقة الفريق."),
    approved: tx(lang, "Offre approuvée : vous apparaissez dans la liste des mentors.", "Offer approved: you appear in the mentor list.", "العرض معتمد: تظهر في قائمة المرشدين."),
    suspended: tx(lang, "Offre suspendue par l'équipe.", "Offer suspended by the team.", "علّق الفريق العرض."),
  })[mentor.status];

  return (
    <div className={box}>
      <h3 className="font-semibold">{tx(lang, "Proposer un mentorat", "Offer mentoring", "اقتراح الإرشاد")}</h3>
      {msg && <Flash text={msg.text} error={msg.error} />}
      {mentor && !editing ? (
        <>
          <p className="text-small" data-mentor-status={mentor.status}>{statusText}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => { setEditing(true); setCommit(false); setMsg(null); }}>{tx(lang, "Modifier mon offre", "Edit my offer", "تعديل عرضي")}</Button>
            <Button size="sm" variant="ghost" onClick={() => confirm(tx(lang, "Retirer votre offre de mentorat ?", "Withdraw your mentoring offer?", "سحب عرض الإرشاد؟")) && alumniApi.withdrawMentor(uid).then(() => { setMsg({ text: tx(lang, "Offre retirée.", "Offer withdrawn.", "سُحب العرض.") }); onChange(); }, (x) => err(alumniError(x, lang)))}>{tx(lang, "Retirer mon offre", "Withdraw my offer", "سحب عرضي")}</Button>
          </div>
        </>
      ) : !mentor && !editing ? (
        <>
          <p className="text-small text-ink-secondary">{tx(lang, "Ouvert aux anciens confirmés et aux experts ou formateurs reconnus par l'équipe.", "Open to confirmed alumni and to experts or trainers recognised by the team.", "متاح للخريجين المؤكَّدين وللخبراء أو المدرّبين الذين يعتمدهم الفريق.")}</p>
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>{tx(lang, "Préparer mon offre", "Prepare my offer", "إعداد عرضي")}</Button>
        </>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-3">
          <fieldset><legend className="mb-2 text-small font-medium">{tx(lang, "Thèmes (1 à 8)", "Topics (1 to 8)", "المواضيع (من 1 إلى 8)")}</legend>
            <div className="flex flex-wrap gap-1.5">{Object.keys(THEMES).map((k) => <button key={k} type="button" aria-pressed={topics.includes(k)} className={chip(topics.includes(k))} onClick={() => flip(topics, setTopics, k)}>{labelOf(THEMES, k, lang)}</button>)}</div></fieldset>
          <fieldset><legend className="mb-2 text-small font-medium">{tx(lang, "Langues", "Languages", "اللغات")}</legend>
            <div className="flex flex-wrap gap-1.5">{Object.keys(LANG_NAME).map((k) => <button key={k} type="button" aria-pressed={languages.includes(k)} className={chip(languages.includes(k))} onClick={() => flip(languages, setLanguages, k)}>{labelOf(LANG_NAME, k, lang)}</button>)}</div></fieldset>
          <label className="block text-small font-medium">{tx(lang, "Présentation (20 à 600 caractères, sans coordonnées)", "Statement (20 to 600 characters, no contact details)", "التعريف (من 20 إلى 600 حرف، دون بيانات اتصال)")}
            <textarea value={statement} onChange={(e) => setStatement(e.target.value)} rows={4} maxLength={600} className="mt-1.5 block w-full rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-small" /></label>
          <label className="block text-small font-medium">{tx(lang, "Nombre de personnes accompagnées en même temps", "People mentored at the same time", "عدد الأشخاص المرافَقين في الوقت نفسه")}
            <select value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="mt-1.5 block h-10 rounded-md border border-line-strong bg-surface-elevated px-2 text-small">{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <label className="flex items-start gap-2 text-small"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 accent-canopy" /><span>{tx(lang, "J'ai 18 ans ou plus.", "I am 18 or over.", "عمري 18 عامًا أو أكثر.")}</span></label>
          <label className="flex items-start gap-2 text-small"><input type="checkbox" checked={commit} onChange={(e) => setCommit(e.target.checked)} className="mt-1 accent-canopy" />
            <span>{tx(lang, "Je m'engage à respecter la ", "I commit to the ", "ألتزم بـ")}{safeguarding && <a href={safeguarding.document_url} target="_blank" rel="noopener noreferrer" className="link">{tx(lang, `politique de protection (version ${safeguarding.version})`, `safeguarding policy (version ${safeguarding.version})`, `سياسة الحماية (النسخة ${safeguarding.version})`)}</a>}.</span></label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm">{mentor ? tx(lang, "Enregistrer et soumettre à nouveau", "Save and resubmit", "حفظ وإعادة الإرسال") : tx(lang, "Envoyer mon offre", "Send my offer", "إرسال عرضي")}</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => { setEditing(false); setMsg(null); }}>{tx(lang, "Annuler", "Cancel", "إلغاء")}</Button>
          </div>
        </form>
      )}
    </div>
  );
}

function MentorshipsBlock({ rows, onChange }: { rows: Mentorship[]; onChange: () => void }) {
  const { t, lang } = useLocale();
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const act = (id: string, s: MentorshipStatus, ok: string) => alumniApi.setMentorship(id, s).then(() => { setMsg({ text: ok }); onChange(); }, (e) => setMsg({ text: alumniError(e, lang), error: true }));
  const mine = rows.filter((r) => r.my_role !== "admin");
  if (!mine.length) return null;
  return (
    <div className={box} data-mentorships>
      <h3 className="font-semibold">{tx(lang, "Mes demandes de mentorat", "My mentoring requests", "طلبات الإرشاد الخاصة بي")}</h3>
      {msg && <Flash text={msg.text} error={msg.error} />}
      <ul className="divide-y divide-line-subtle">
        {mine.map((r) => (
          <li key={r.id} data-mentorship={r.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
            <p className="text-small"><span className="font-medium">{r.my_role === "mentor" ? tx(lang, `De ${r.mentee_name}`, `From ${r.mentee_name}`, `من ${r.mentee_name}`) : tx(lang, `À ${r.mentor_name}`, `To ${r.mentor_name}`, `إلى ${r.mentor_name}`)}</span>{" · "}<Tag>{t(MENTORSHIP_STATUS[r.status])}</Tag></p>
            <p className="text-small text-ink-secondary">{r.message}</p>
            {r.status === "accepted" && <p className="text-caption text-ink-secondary">{tx(lang, "L'équipe AGAC vous contactera tous les deux pour organiser la mise en relation.", "The AGAC team will contact you both to arrange the introduction.", "سيتواصل فريق AGAC معكما لترتيب التعارف.")}</p>}
            <div className="flex flex-wrap gap-2">
              {r.my_role === "mentor" && r.status === "pending" && <>
                <Button size="sm" onClick={() => act(r.id, "accepted", tx(lang, "Demande acceptée.", "Request accepted.", "قُبل الطلب."))}>{tx(lang, "Accepter", "Accept", "قبول")}</Button>
                <Button size="sm" variant="secondary" onClick={() => act(r.id, "declined", tx(lang, "Demande déclinée.", "Request declined.", "رُفض الطلب."))}>{tx(lang, "Décliner", "Decline", "رفض")}</Button>
              </>}
              {r.my_role === "mentee" && r.status === "pending" && <Button size="sm" variant="secondary" onClick={() => act(r.id, "withdrawn", tx(lang, "Demande retirée.", "Request withdrawn.", "سُحب الطلب."))}>{tx(lang, "Retirer ma demande", "Withdraw my request", "سحب طلبي")}</Button>}
              {r.status === "accepted" && <Button size="sm" variant="secondary" onClick={() => act(r.id, "closed", tx(lang, "Accompagnement terminé.", "Mentorship closed.", "انتهى الإرشاد."))}>{tx(lang, "Terminer l'accompagnement", "Close the mentorship", "إنهاء الإرشاد")}</Button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReportBlock() {
  const { lang } = useLocale();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const r = reason.trim();
    if (r.length < 10 || r.length > 1000) return setMsg({ text: tx(lang, "Décrivez la situation en 10 à 1 000 caractères.", "Describe the situation in 10 to 1,000 characters.", "صف الوضع في 10 إلى 1000 حرف."), error: true });
    try { await alumniApi.report(null, r); setReason(""); setOpen(false); setMsg({ text: tx(lang, "Signalement transmis aux administrateurs. Merci.", "Report sent to the administrators. Thank you.", "أُرسل البلاغ إلى المسؤولين. شكرًا لك.") }); }
    catch (x) { setMsg({ text: alumniError(x, lang), error: true }); }
  }
  return (
    <div className={box}>
      <h3 className="font-semibold">{tx(lang, "Signaler un problème", "Report a concern", "الإبلاغ عن مشكلة")}</h3>
      <p className="text-small text-ink-secondary">{tx(lang, "Un comportement vous inquiète dans le réseau ou un accompagnement ? Seuls les administrateurs liront votre signalement. En cas de danger immédiat, contactez les services d'urgence.", "Worried about behaviour in the network or in a mentorship? Only administrators will read your report. In immediate danger, contact the emergency services.", "هل يقلقك سلوك ما في الشبكة أو في إرشاد؟ لن يطّلع على بلاغك إلا المسؤولون. في حالة الخطر الداهم، اتصل بخدمات الطوارئ.")}</p>
      {msg && <Flash text={msg.text} error={msg.error} />}
      {!open ? <Button size="sm" variant="secondary" onClick={() => { setOpen(true); setMsg(null); }}>{tx(lang, "Faire un signalement", "Make a report", "تقديم بلاغ")}</Button>
        : <form onSubmit={submit} noValidate className="space-y-3">
            <label className="block text-small font-medium">{tx(lang, "Ce qui s'est passé", "What happened", "ما الذي حدث")}
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} maxLength={1000} className="mt-1.5 block w-full rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-small" /></label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm">{tx(lang, "Envoyer le signalement", "Send the report", "إرسال البلاغ")}</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>{tx(lang, "Annuler", "Cancel", "إلغاء")}</Button>
            </div>
          </form>}
    </div>
  );
}
