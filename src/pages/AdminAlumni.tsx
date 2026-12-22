import { useState, type FormEvent, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { CONTENT_AVAILABLE, useAsync } from "@/lib/content";
import { alumniApi, type AlumniStatus, type MentorStatus, type PolicyKind } from "@/lib/alumni";
import { todayIso } from "@/lib/results";
import { RequireAuth } from "@/components/auth";
import { Button, EmptyState, Notice, Section, Tag, btn } from "@/components/ui";
import { ServerOnly, inputCls } from "@/components/editorial";
import { MENTORSHIP_STATUS, POLICY_KIND, alumniError, fmtDay, inForce, tx } from "@/components/AlumniMentoring";
import { LANG_NAME, THEMES, labelOf } from "@/content/library";
import { Seo } from "@/components/layout/Seo";
import { ListSkeleton, LoadError } from "./News";

export default function AdminAlumni() {
  const { lang } = useLocale();
  if (!CONTENT_AVAILABLE) return <ServerOnly title={tx(lang, "Administration des anciens et du mentorat", "Alumni and mentoring administration", "إدارة الخريجين والإرشاد")} />;
  return <RequireAuth need="admin"><Inner /></RequireAuth>;
}

const ALUMNI_STATUS: Record<AlumniStatus, [string, string, string]> = {
  requested: ["À confirmer", "To confirm", "في انتظار التأكيد"], confirmed: ["Confirmé", "Confirmed", "مؤكَّد"], declined: ["Non confirmé", "Not confirmed", "غير مؤكَّد"],
};
const MENTOR_STATUS: Record<MentorStatus, [string, string, string]> = {
  pending: ["À examiner", "To review", "قيد المراجعة"], approved: ["Approuvé", "Approved", "معتمد"], suspended: ["Suspendu", "Suspended", "معلَّق"],
};

function Panel({ id, title, lead, children }: { id: string; title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-h3">{title}</h2>
      {lead && <p className="max-w-3xl text-small text-ink-secondary">{lead}</p>}
      {children}
    </section>
  );
}
const th = "p-3 text-start";
function Table({ caption, head, children, min = "min-w-[720px]" }: { caption: string; head: string[]; children: ReactNode; min?: string }) {
  const { lang } = useLocale();
  return (
  <div className="relative overflow-x-auto rounded-lg border hairline bg-surface-elevated" tabIndex={0} role="region" aria-label={`${caption}, ${tx(lang, "tableau", "table", "جدول")}`}>
    <table className={`w-full ${min} text-start text-small`}>
      <caption className="sr-only">{caption}</caption>
      <thead className="border-b hairline bg-ivory text-caption uppercase tracking-wide text-ink-secondary"><tr>{head.map((h, i) => <th key={i} scope="col" className={th}>{h}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>
  );
}

function Inner() {
  const { t, lang } = useLocale();
  const L3 = (v: [string, string, string]) => tx(lang, v[0], v[1], v[2]);
  const pol = useAsync(() => Promise.all([alumniApi.status(), alumniApi.policies()]), []);
  const alumni = useAsync(() => alumniApi.allAlumni(), []);
  const mentors = useAsync(() => alumniApi.allMentors(), []);
  const pairs = useAsync(() => alumniApi.mentorships(), []);
  const reports = useAsync(() => alumniApi.reports(), []);
  const [flash, setFlash] = useState<{ text: string; error?: boolean } | null>(null);
  const run = async (fn: () => Promise<void>, ok: string, reload: () => void) => {
    try { await fn(); setFlash({ text: ok }); reload(); } catch (e) { setFlash({ text: alumniError(e, lang), error: true }); }
  };
  const title = tx(lang, "Anciens et mentorat", "Alumni and mentoring", "الخريجون والإرشاد");
  const open = pol.status === "ready" && pol.data![0].open;
  const current = pol.status === "ready" ? inForce(pol.data![1]) : {};
  const state = (s: { status: string; error?: string; reload: () => void }) => s.status === "loading" ? <ListSkeleton rows={2} /> : s.status === "error" ? <LoadError error={s.error} onRetry={s.reload} /> : null;

  return (
    <>
      <Seo title={title} noindex />
      <Section className="!pt-8">
        <div className="mb-6 space-y-2">
          <p className="eyebrow">{tx(lang, "Administration · AGAC Connect", "Administration · AGAC Connect", "الإدارة · AGAC Connect")}</p>
          <h1 className="text-h1">{title}</h1>
          <p className="max-w-3xl text-small text-ink-secondary">{tx(lang,
            "Cette page est réservée aux administrateurs. Elle contient des données personnelles : ne les copiez pas hors de la plateforme. Le réseau reste fermé tant que les deux politiques ne sont pas enregistrées comme validées.",
            "This page is restricted to administrators. It holds personal data: do not copy it outside the platform. The network stays closed until both policies are recorded as validated.",
            "هذه الصفحة مخصّصة للمسؤولين، وتحتوي على بيانات شخصية: لا تنسخها خارج المنصة. تبقى الشبكة مغلقة إلى أن تُسجَّل السياستان بوصفهما معتمدتين.")}</p>
        </div>
        <div role={flash?.error ? "alert" : "status"} aria-live="polite" className={`mb-4 min-h-[1.5rem] text-small font-medium ${flash?.error ? "text-status-error" : "text-forest"}`}>{flash?.text}</div>

        <div className="space-y-12">
          <Panel id="adm-policies" title={tx(lang, "Politiques validées", "Validated policies", "السياسات المعتمدة")}
            lead={tx(lang, "Enregistrez uniquement un document validé par ISEC CHAD et publié en ligne. Un enregistrement n'est jamais modifié : pour une nouvelle version, retirez la version en vigueur puis enregistrez la nouvelle. Les accords donnés sous l'ancienne version de la politique de consentement deviennent caducs.", "Record only a document validated by ISEC CHAD and published online. A record is never edited: for a new version, retire the version in force, then record the new one. Agreements given under the previous consent policy lapse.", "لا تسجّل إلا وثيقة صادقت عليها ISEC CHAD ونُشرت على الإنترنت. لا يُعدَّل أي تسجيل: لنسخة جديدة، اسحب النسخة السارية ثم سجّل الجديدة. تسقط الموافقات الممنوحة وفق النسخة السابقة من سياسة الموافقة.")}>
            {state(pol) ?? (
              <>
                <Notice tone={open ? "integrity" : "warning"} title={open ? tx(lang, "Réseau ouvert", "Network open", "الشبكة مفتوحة") : tx(lang, "Réseau fermé", "Network closed", "الشبكة مغلقة")}>
                  {open ? tx(lang, "Les deux politiques sont en vigueur.", "Both policies are in force.", "السياستان ساريتان.")
                    : tx(lang, "Il manque au moins une politique validée. Aucune inscription, aucune liste et aucune demande ne sont possibles.", "At least one validated policy is missing. No sign-up, list or request is possible.", "تنقص سياسة معتمدة واحدة على الأقل. لا يمكن التسجيل ولا عرض القوائم ولا تقديم الطلبات.")}
                </Notice>
                {pol.data![1].length > 0 && (
                  <Table caption={tx(lang, "Politiques enregistrées", "Recorded policies", "السياسات المسجّلة")} head={[tx(lang, "Politique", "Policy", "السياسة"), tx(lang, "Validation", "Validation", "المصادقة"), tx(lang, "État", "State", "الحالة"), tx(lang, "Actions", "Actions", "إجراءات")]}>
                    {pol.data![1].map((p) => {
                      const live = current[p.kind]?.id === p.id;
                      return (
                        <tr key={p.id} data-policy-row={p.kind} className="border-b hairline align-top last:border-0">
                          <th scope="row" className="p-3 text-start font-medium">{t(POLICY_KIND[p.kind])}<span className="block text-caption font-normal text-ink-secondary">{p.title} · v{p.version} · <a href={p.document_url} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1">{tx(lang, "document", "document", "الوثيقة")}<ExternalLink aria-hidden className="size-3" /></a></span></th>
                          <td className="p-3">{p.validated_by}<span className="block text-caption text-ink-secondary">{fmtDay(p.validated_on, lang)}</span></td>
                          <td className="p-3">{live ? <Tag tone="vegetation">{tx(lang, "En vigueur", "In force", "سارية")}</Tag> : p.retired_on ? <Tag>{tx(lang, `Retirée le ${fmtDay(p.retired_on, lang)}`, `Retired on ${fmtDay(p.retired_on, lang)}`, `سُحبت في ${fmtDay(p.retired_on, lang)}`)}</Tag> : <Tag>{tx(lang, "Pas en vigueur", "Not in force", "غير سارية")}</Tag>}</td>
                          <td className="p-3">{!p.retired_on && <button type="button" className={btn("ghost", "sm")} onClick={() => confirm(tx(lang, "Retirer cette version dès aujourd'hui ? Si c'est la seule version en vigueur, le réseau fermera.", "Retire this version from today? If it is the only version in force, the network will close.", "سحب هذه النسخة اعتبارًا من اليوم؟ إن كانت النسخة السارية الوحيدة فستُغلق الشبكة.")) && run(() => alumniApi.retirePolicy(p.id, todayIso()), tx(lang, "Version retirée.", "Version retired.", "سُحبت النسخة."), pol.reload)}>{tx(lang, "Retirer", "Retire", "سحب")}<span className="sr-only"> {p.title} v{p.version}</span></button>}</td>
                        </tr>
                      );
                    })}
                  </Table>
                )}
                <PolicyForm openKinds={pol.data![1].filter((p) => !p.retired_on).map((p) => p.kind)} onSaved={(m) => { setFlash({ text: m }); pol.reload(); }} onError={(m) => setFlash({ text: m, error: true })} />
              </>
            )}
          </Panel>

          <Panel id="adm-alumni" title={tx(lang, "Demandes d'adhésion au réseau", "Alumni requests", "طلبات الانضمام إلى الشبكة")}
            lead={tx(lang, "Confirmez une participation seulement après l'avoir vérifiée dans la liste des participants de l'édition. Seul le membre peut accepter d'apparaître dans la liste.", "Confirm a participation only after checking it against the edition's list of participants. Only the member can agree to appear in the list.", "لا تؤكّد مشاركة إلا بعد التحقق منها في قائمة المشاركين في الدورة. لا يستطيع الموافقة على الظهور في القائمة إلا العضو نفسه.")}>
            {state(alumni) ?? (!alumni.data!.length ? <EmptyState title={tx(lang, "Aucune demande", "No requests", "لا توجد طلبات")} /> : (
              <Table caption={tx(lang, "Demandes d'adhésion", "Alumni requests", "طلبات الانضمام")} head={[tx(lang, "Membre", "Member", "العضو"), tx(lang, "Édition", "Edition", "الدورة"), tx(lang, "Statut", "Status", "الحالة"), tx(lang, "Liste", "Listing", "القائمة"), tx(lang, "Actions", "Actions", "إجراءات")]}>
                {alumni.data!.map((a) => (
                  <tr key={a.id} data-alumni-row={a.status} className="border-b hairline align-top last:border-0">
                    <th scope="row" className="p-3 text-start font-medium">{a.display_name ?? "?"}<span className="block text-caption font-normal text-ink-secondary">{fmtDay(a.created_at, lang)}</span></th>
                    <td className="p-3">AGAC {a.edition_id}</td>
                    <td className="p-3"><Tag tone={a.status === "confirmed" ? "vegetation" : a.status === "declined" ? "warning" : "neutral"}>{L3(ALUMNI_STATUS[a.status])}</Tag></td>
                    <td className="p-3 text-caption">{a.consent_listing ? (a.consent_policy_id === current.alumni_consent?.id ? tx(lang, "Accord en vigueur", "Current agreement", "موافقة سارية") : tx(lang, "Accord caduc", "Lapsed agreement", "موافقة ساقطة")) : tx(lang, "Pas d'accord", "No agreement", "لا موافقة")}</td>
                    <td className="p-3"><div className="flex flex-wrap gap-1.5">
                      {a.status !== "confirmed" && <button type="button" className={btn("secondary", "sm")} onClick={() => run(() => alumniApi.setAlumniStatus(a.id, "confirmed"), tx(lang, "Participation confirmée.", "Participation confirmed.", "تأكّدت المشاركة."), alumni.reload)}>{tx(lang, "Confirmer", "Confirm", "تأكيد")}<span className="sr-only"> {a.display_name}</span></button>}
                      {a.status !== "declined" && <button type="button" className={btn("ghost", "sm")} onClick={() => run(() => alumniApi.setAlumniStatus(a.id, "declined"), tx(lang, "Demande non confirmée.", "Request not confirmed.", "لم يُؤكَّد الطلب."), alumni.reload)}>{tx(lang, "Ne pas confirmer", "Do not confirm", "عدم التأكيد")}<span className="sr-only"> {a.display_name}</span></button>}
                    </div></td>
                  </tr>
                ))}
              </Table>
            ))}
          </Panel>

          <Panel id="adm-mentors" title={tx(lang, "Offres de mentorat", "Mentoring offers", "عروض الإرشاد")}
            lead={tx(lang, "Un mentor doit être un ancien confirmé ou avoir le rôle expert ou formateur. Une offre modifiée revient à l'examen.", "A mentor must be a confirmed alumnus or hold the expert or trainer role. An edited offer comes back for review.", "يجب أن يكون المرشد خرّيجًا مؤكَّدًا أو حاملًا لدور خبير أو مدرّب. ويعود العرض المعدَّل إلى المراجعة.")}>
            {state(mentors) ?? (!mentors.data!.length ? <EmptyState title={tx(lang, "Aucune offre", "No offers", "لا توجد عروض")} /> : (
              <Table caption={tx(lang, "Offres de mentorat", "Mentoring offers", "عروض الإرشاد")} head={[tx(lang, "Mentor", "Mentor", "المرشد"), tx(lang, "Offre", "Offer", "العرض"), tx(lang, "Statut", "Status", "الحالة"), tx(lang, "Actions", "Actions", "إجراءات")]} min="min-w-[820px]">
                {mentors.data!.map((m) => (
                  <tr key={m.id} data-mentor-row={m.status} className="border-b hairline align-top last:border-0">
                    <th scope="row" className="p-3 text-start font-medium">{m.display_name ?? "?"}<span className="block text-caption font-normal text-ink-secondary">{tx(lang, `Capacité : ${m.capacity}`, `Capacity: ${m.capacity}`, `القدرة: ${m.capacity}`)}</span></th>
                    <td className="max-w-md p-3"><p>{m.statement}</p><p className="mt-1 text-caption text-ink-secondary">{m.topics.map((x) => labelOf(THEMES, x, lang)).join(", ")} · {m.languages.map((x) => labelOf(LANG_NAME, x, lang)).join(", ")}</p></td>
                    <td className="p-3"><Tag tone={m.status === "approved" ? "vegetation" : m.status === "suspended" ? "warning" : "neutral"}>{L3(MENTOR_STATUS[m.status])}</Tag></td>
                    <td className="p-3"><div className="flex flex-wrap gap-1.5">
                      {m.status !== "approved" && <button type="button" className={btn("secondary", "sm")} onClick={() => run(() => alumniApi.setMentorStatus(m.id, "approved"), tx(lang, "Mentor approuvé.", "Mentor approved.", "اعتُمد المرشد."), mentors.reload)}>{tx(lang, "Approuver", "Approve", "اعتماد")}<span className="sr-only"> {m.display_name}</span></button>}
                      {m.status !== "suspended" && <button type="button" className={btn("ghost", "sm")} onClick={() => run(() => alumniApi.setMentorStatus(m.id, "suspended"), tx(lang, "Offre suspendue.", "Offer suspended.", "عُلّق العرض."), mentors.reload)}>{tx(lang, "Suspendre", "Suspend", "تعليق")}<span className="sr-only"> {m.display_name}</span></button>}
                    </div></td>
                  </tr>
                ))}
              </Table>
            ))}
          </Panel>

          <Panel id="adm-pairs" title={tx(lang, "Demandes de mentorat", "Mentoring requests", "طلبات الإرشاد")}
            lead={tx(lang, "Après une acceptation, contactez les deux personnes pour organiser la mise en relation. Les demandes sont conservées pour le suivi de la protection.", "After an acceptance, contact both people to arrange the introduction. Requests are kept for safeguarding follow-up.", "بعد القبول، تواصل مع الشخصين لترتيب التعارف. تُحفظ الطلبات لمتابعة الحماية.")}>
            {state(pairs) ?? (!pairs.data!.length ? <EmptyState title={tx(lang, "Aucune demande", "No requests", "لا توجد طلبات")} /> : (
              <Table caption={tx(lang, "Demandes de mentorat", "Mentoring requests", "طلبات الإرشاد")} head={[tx(lang, "Personnes", "People", "الأشخاص"), tx(lang, "Message", "Message", "الرسالة"), tx(lang, "Statut", "Status", "الحالة"), tx(lang, "Actions", "Actions", "إجراءات")]}>
                {pairs.data!.map((r) => (
                  <tr key={r.id} className="border-b hairline align-top last:border-0">
                    <th scope="row" className="p-3 text-start font-medium">{tx(lang, `${r.mentee_name}, auprès de ${r.mentor_name}`, `${r.mentee_name}, to ${r.mentor_name}`, `${r.mentee_name}، إلى ${r.mentor_name}`)}<span className="block text-caption font-normal text-ink-secondary">{fmtDay(r.created_at, lang)}</span></th>
                    <td className="max-w-md p-3">{r.message}</td>
                    <td className="p-3"><Tag>{t(MENTORSHIP_STATUS[r.status])}</Tag></td>
                    <td className="p-3">{(r.status === "pending" || r.status === "accepted") && <button type="button" className={btn("ghost", "sm")} onClick={() => run(() => alumniApi.setMentorship(r.id, "closed"), tx(lang, "Demande clôturée.", "Request closed.", "أُغلق الطلب."), pairs.reload)}>{tx(lang, "Clôturer", "Close", "إغلاق")}</button>}</td>
                  </tr>
                ))}
              </Table>
            ))}
          </Panel>

          <Panel id="adm-reports" title={tx(lang, "Signalements", "Safeguarding reports", "البلاغات")}
            lead={tx(lang, "Traitez chaque signalement selon la politique de protection en vigueur. En cas de danger, suivez la procédure d'urgence prévue par la politique.", "Handle each report under the safeguarding policy in force. In case of danger, follow the emergency procedure set by the policy.", "عالج كل بلاغ وفق سياسة الحماية السارية. وفي حالة الخطر، اتبع إجراء الطوارئ المنصوص عليه في السياسة.")}>
            {state(reports) ?? (!reports.data!.length ? <EmptyState title={tx(lang, "Aucun signalement", "No reports", "لا توجد بلاغات")} /> : (
              <ul className="space-y-3">
                {reports.data!.map((r) => <ReportRow key={r.id} r={r} onDone={(m, err) => { setFlash({ text: m, error: err }); if (!err) reports.reload(); }} />)}
              </ul>
            ))}
          </Panel>
        </div>
      </Section>
    </>
  );
}

function ReportRow({ r, onDone }: { r: Awaited<ReturnType<typeof alumniApi.reports>>[number]; onDone: (m: string, err?: boolean) => void }) {
  const { lang } = useLocale();
  const [note, setNote] = useState("");
  return (
    <li data-report={r.resolved_at ? "resolved" : "open"} className="space-y-2 rounded-lg border hairline bg-surface-elevated p-4">
      <p className="text-caption text-ink-secondary">{fmtDay(r.created_at, lang)} · {r.request_id ? tx(lang, "Lié à une demande de mentorat", "Linked to a mentoring request", "مرتبط بطلب إرشاد") : tx(lang, "Signalement général", "General report", "بلاغ عام")}</p>
      <p className="text-small">{r.reason}</p>
      {r.resolved_at
        ? <p className="text-caption text-forest">{tx(lang, `Traité le ${fmtDay(r.resolved_at, lang)}`, `Handled on ${fmtDay(r.resolved_at, lang)}`, `عولج في ${fmtDay(r.resolved_at, lang)}`)}{r.resolution_note ? ` · ${r.resolution_note}` : ""}</p>
        : <form className="flex flex-col gap-2 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); alumniApi.resolveReport(r.id, note.trim()).then(() => onDone(tx(lang, "Signalement marqué comme traité.", "Report marked as handled.", "عُلّم البلاغ بوصفه معالَجًا.")), (x) => onDone(alumniError(x, lang), true)); }}>
            <label className="block flex-1 text-small font-medium">{tx(lang, "Note de suivi (facultatif, 500 caractères)", "Follow-up note (optional, 500 characters)", "ملاحظة المتابعة (اختيارية، 500 حرف)")}<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={inputCls} /></label>
            <Button type="submit" size="sm" variant="secondary">{tx(lang, "Marquer comme traité", "Mark as handled", "تعليمه بوصفه معالَجًا")}</Button>
          </form>}
    </li>
  );
}

function PolicyForm({ openKinds, onSaved, onError }: { openKinds: PolicyKind[]; onSaved: (m: string) => void; onError: (m: string) => void }) {
  const { t, lang } = useLocale();
  const [kind, setKind] = useState<PolicyKind>("alumni_consent");
  const [busy, setBusy] = useState(false);
  const blocked = openKinds.includes(kind);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const row = { kind, version: v("version"), title: v("title"), document_url: v("document_url"), validated_by: v("validated_by"), validated_on: v("validated_on") };
    if (blocked) return onError(tx(lang, "Retirez d'abord la version en vigueur de cette politique.", "Retire the version of this policy in force first.", "اسحب أولًا النسخة السارية من هذه السياسة."));
    if (!row.version || row.title.length < 3) return onError(tx(lang, "Indiquez la version et le titre du document.", "Enter the document's version and title.", "أدخل نسخة الوثيقة وعنوانها."));
    if (!/^https:\/\//.test(row.document_url)) return onError(tx(lang, "Le lien du document doit commencer par https://", "The document link must start with https://", "يجب أن يبدأ رابط الوثيقة بـ https://"));
    if (row.validated_by.length < 2 || row.validated_by.includes("@")) return onError(tx(lang, "Indiquez l'instance d'ISEC CHAD qui a validé le document, pas une adresse e-mail.", "Enter the ISEC CHAD body that validated the document, not an email address.", "أدخل الجهة في ISEC CHAD التي صادقت على الوثيقة، وليس عنوان بريد إلكتروني."));
    if (!row.validated_on || row.validated_on > todayIso()) return onError(tx(lang, "La date de validation est requise et ne peut pas être dans le futur.", "The validation date is required and cannot be in the future.", "تاريخ المصادقة مطلوب ولا يمكن أن يكون في المستقبل."));
    if (!confirm(tx(lang, "Confirmez-vous que ce document a été validé par l'instance indiquée ? L'enregistrement ne pourra pas être modifié.", "Do you confirm this document was validated by the body stated? The record cannot be edited afterwards.", "هل تؤكّد أن هذه الوثيقة صادقت عليها الجهة المذكورة؟ لا يمكن تعديل التسجيل لاحقًا."))) return;
    setBusy(true);
    try { await alumniApi.recordPolicy(row); form.reset(); onSaved(tx(lang, "Politique enregistrée.", "Policy recorded.", "سُجّلت السياسة.")); }
    catch (x) { onError(alumniError(x, lang)); }
    finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-lg border hairline bg-surface-elevated p-5" aria-labelledby="pf-title">
      <h3 id="pf-title" className="font-semibold">{tx(lang, "Enregistrer une politique validée", "Record a validated policy", "تسجيل سياسة معتمدة")}</h3>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-small font-medium">{tx(lang, "Politique", "Policy", "السياسة")}
          <select value={kind} onChange={(e) => setKind(e.target.value as PolicyKind)} className={inputCls}>{(["alumni_consent", "child_protection"] as PolicyKind[]).map((k) => <option key={k} value={k}>{t(POLICY_KIND[k])}</option>)}</select></label>
        <label className="block text-small font-medium">{tx(lang, "Version", "Version", "النسخة")}<input name="version" maxLength={20} placeholder="1.0" className={inputCls} /></label>
        <label className="block text-small font-medium md:col-span-2">{tx(lang, "Titre du document", "Document title", "عنوان الوثيقة")}<input name="title" maxLength={200} className={inputCls} /></label>
        <label className="block text-small font-medium md:col-span-2">{tx(lang, "Lien public du document (https)", "Public link to the document (https)", "الرابط العام للوثيقة (https)")}<input name="document_url" type="url" inputMode="url" placeholder="https://" className={inputCls} /></label>
        <label className="block text-small font-medium">{tx(lang, "Validé par (instance d'ISEC CHAD)", "Validated by (ISEC CHAD body)", "صادقت عليها (جهة في ISEC CHAD)")}<input name="validated_by" maxLength={200} className={inputCls} /></label>
        <label className="block text-small font-medium">{tx(lang, "Date de validation", "Validation date", "تاريخ المصادقة")}<input name="validated_on" type="date" max={todayIso()} className={inputCls} /></label>
      </div>
      {blocked && <p className="text-small text-status-error">{tx(lang, "Une version de cette politique est déjà en cours : retirez-la avant d'enregistrer la nouvelle.", "A version of this policy is already open: retire it before recording the new one.", "توجد نسخة قائمة من هذه السياسة: اسحبها قبل تسجيل الجديدة.")}</p>}
      <Button type="submit" size="sm" disabled={busy} aria-busy={busy}>{tx(lang, "Enregistrer", "Record", "تسجيل")}</Button>
    </form>
  );
}
