import { field } from "@/i18n/field";
import { intlLocale } from "@/i18n/locale";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Award, BadgeCheck, Printer, ShieldAlert, ShieldCheck } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { useAsync } from "@/lib/content";
import { learningApi } from "@/lib/learning";
import { asset } from "@/lib/base";
import { SITE } from "@/config/site";
import { Button, EmptyState, Notice, PageHeader, Section } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { LoadError } from "./News";
import { PageLoading } from "./PageLoading";

const CODE = /^AGAC-\d{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

/**
 * /certificats: verify a certificate by its code.
 * /certificats/:code: the certificate itself, with its status. Only the holder's name as
 * printed, the course, its duration and the date are public; nothing else about the holder.
 * Pages are kept out of search engines (they carry a person's name).
 */
export default function CertificatePage() {
  const { code = "" } = useParams();
  return code ? <CertificateView code={code.toUpperCase()} /> : <VerifyForm />;
}

function VerifyForm({ initial = "" }: { initial?: string }) {
  const { lang, to } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const navigate = useNavigate();
  const [value, setValue] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const c = value.trim().toUpperCase().replace(/\s+/g, "");
    if (!CODE.test(c)) { setErr(ar ? "الصيغة المتوقعة: AGAC-2026-XXXX-XXXX." : fr ? "Format attendu : AGAC-2026-XXXX-XXXX." : "Expected format: AGAC-2026-XXXX-XXXX."); return; }
    navigate(`${to("certificates")}/${c}`);
  };
  return (
    <>
      <Seo title={ar ? "التحقق من شهادة" : fr ? "Vérifier un certificat" : "Verify a certificate"} description={ar ? "تحقّق من صحة شهادة AGAC Formation بواسطة رمزها." : fr ? "Vérifiez l'authenticité d'un certificat AGAC Formation à partir de son code." : "Check that an AGAC Formation certificate is genuine using its code."} />
      <PageHeader eyebrow="AGAC Formation" title={ar ? "التحقق من شهادة" : fr ? "Vérifier un certificat" : "Verify a certificate"}
        lead={ar ? "أدخل الرمز المطبوع على الشهادة. يعرض التحقق اسم الحامل والدورة والتاريخ وما إذا كانت الشهادة لا تزال صالحة." : fr ? "Saisissez le code imprimé sur le certificat. La vérification indique le nom du titulaire, la formation, la date et si le certificat est toujours valide." : "Enter the code printed on the certificate. The check shows the holder's name, the course, the date and whether the certificate is still valid."} />
      <Section>
        <form onSubmit={submit} noValidate className="max-w-md space-y-3">
          <label htmlFor="cert-code" className="block text-small font-medium">{ar ? "رمز الشهادة" : fr ? "Code du certificat" : "Certificate code"}</label>
          <input id="cert-code" value={value} onChange={(e) => setValue(e.target.value)} placeholder="AGAC-2026-XXXX-XXXX" autoComplete="off" spellCheck={false}
            aria-invalid={!!err || undefined} aria-describedby={err ? "cert-code-err" : undefined}
            className="w-full rounded-md border border-line-strong bg-surface px-3 py-2.5 font-mono uppercase tracking-wide" />
          {err && <p id="cert-code-err" role="alert" className="text-small text-status-error">{err}</p>}
          <Button type="submit"><ShieldCheck aria-hidden className="size-4" />{ar ? "تحقّق" : fr ? "Vérifier" : "Verify"}</Button>
        </form>
      </Section>
    </>
  );
}

function CertificateView({ code }: { code: string }) {
  const { lang, to } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const valid = CODE.test(code);
  const res = useAsync(() => (valid ? learningApi.verifyCertificate(code) : Promise.resolve(null)), [code]);
  if (res.status === "loading") return <PageLoading />;
  if (res.status === "error") return <Section><Seo title={ar ? "الشهادة" : fr ? "Certificat" : "Certificate"} noindex /><LoadError error={res.error} onRetry={res.reload} /></Section>;
  const c = res.data;
  if (!c) {
    return (
      <Section>
        <Seo title={ar ? "الشهادة غير موجودة" : fr ? "Certificat introuvable" : "Certificate not found"} noindex />
        <div className="max-w-lg space-y-6">
          <EmptyState titleAs="h1" title={ar ? "لا توجد شهادة مطابقة لهذا الرمز" : fr ? "Aucun certificat ne correspond à ce code" : "No certificate matches this code"}>
            {ar ? <>تحقّق من الرمز <span className="font-mono">{code}</span>. كل شهادة AGAC صحيحة مسجّلة دائمًا في هذا السجل.</> : fr ? <>Vérifiez la saisie du code <span className="font-mono">{code}</span>. Un certificat AGAC authentique figure toujours dans ce registre.</>
                : <>Check the code <span className="font-mono">{code}</span>. A genuine AGAC certificate is always in this register.</>}
          </EmptyState>
          <Link to={to("certificates")} className="link text-small">{ar ? "التحقق من رمز آخر" : fr ? "Vérifier un autre code" : "Verify another code"}</Link>
        </div>
      </Section>
    );
  }

  const loc = intlLocale(lang);
  const date = new Date(c.issued_at).toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" });
  const title = field(c, "course_title", lang).text;
  const origin = SITE.url ?? window.location.origin;
  const url = `${origin}${asset(`${to("certificates")}/${c.code}`)}`.replace(/([^:])\/\//g, "$1/");

  return (
    <>
      <Seo title={ar ? `الشهادة ${c.code}` : fr ? `Certificat ${c.code}` : `Certificate ${c.code}`} noindex />
      <Section className="!pt-10">
        <div className="mx-auto max-w-4xl space-y-6">
          {c.revoked ? (
            <Notice tone="warning" title={ar ? "شهادة ملغاة" : fr ? "Certificat révoqué" : "Certificate revoked"}>
              {ar ? `أُلغيت هذه الشهادة في ${new Date(c.revoked_at!).toLocaleDateString(loc)} ولم تعد صالحة.` : fr ? `Ce certificat a été révoqué le ${new Date(c.revoked_at!).toLocaleDateString(loc)} et n'est plus valide.` : `This certificate was revoked on ${new Date(c.revoked_at!).toLocaleDateString(loc)} and is no longer valid.`}
            </Notice>
          ) : (
            <p role="status" className="flex items-center gap-2 rounded-md bg-forest/[0.07] px-4 py-3 text-small font-semibold text-forest print:hidden">
              <BadgeCheck aria-hidden className="size-5" />{ar ? "شهادة صحيحة وصالحة، مسجّلة في سجل AGAC." : fr ? "Certificat authentique et valide, inscrit au registre AGAC." : "Genuine and valid certificate, recorded in the AGAC register."}
            </p>
          )}

          <article aria-labelledby="cert-heading" className="print-area relative overflow-hidden rounded-xl border-2 border-forest/30 bg-surface-elevated px-6 py-10 text-center shadow-sm sm:px-14 sm:py-14">
            <div aria-hidden className="pointer-events-none absolute inset-3 rounded-lg border border-forest/15" />
            <img src={asset("/brand/agac-logo-500.webp")} alt="AGAC, Académie de Gouvernance et d'Activisme Climatique" lang="fr" width={240} height={87} className="mx-auto h-auto w-44 rounded-md" />
            <p className="mt-8 text-meta font-semibold uppercase tracking-[0.2em] text-forest">AGAC Formation</p>
            <h1 id="cert-heading" className="mt-2 font-display text-h2">{ar ? "شهادة إتمام" : fr ? "Certificat de réussite" : "Certificate of completion"}</h1>
            <p className="mt-8 text-small text-ink-secondary">{ar ? "تُمنح لـ" : fr ? "décerné à" : "awarded to"}</p>
            <p className="font-editorial mt-2 text-[clamp(1.75rem,1.2rem+2vw,2.75rem)] leading-tight text-ink">{c.holder_name}</p>
            <p className="mt-6 text-small text-ink-secondary">{ar ? "لنجاحه في اختبار كل وحدة من وحدات الدورة" : fr ? "pour avoir validé, quiz à l'appui, chaque module de la formation" : "for passing the quiz of every module of the course"}</p>
            <p className="mt-2 font-display text-h3 font-semibold">{title}</p>
            {c.duration_hours != null && <p className="mt-1 text-small text-ink-secondary">{ar ? `المدة التقريبية: ${c.duration_hours} ساعة` : fr ? `Durée indicative : ${c.duration_hours} h` : `Indicative duration: ${c.duration_hours} h`}</p>}
            <div className="mx-auto mt-10 grid max-w-2xl gap-4 border-t hairline pt-6 text-start text-caption sm:grid-cols-3">
              <div><p className="font-semibold uppercase tracking-wide text-ink-secondary">{ar ? "صدرت في" : fr ? "Délivré le" : "Issued on"}</p><p className="mt-1 text-small text-ink">{date}</p></div>
              <div><p className="font-semibold uppercase tracking-wide text-ink-secondary">{ar ? "صادرة عن" : fr ? "Délivré par" : "Issued by"}</p><p className="mt-1 text-small text-ink">{ar ? "أكاديمية الحوكمة والنضال المناخي، مبادرة من ISEC CHAD" : fr ? "Académie de Gouvernance et d'Activisme Climatique, une initiative d'ISEC CHAD" : "Académie de Gouvernance et d'Activisme Climatique, an initiative of ISEC CHAD"}</p></div>
              <div><p className="font-semibold uppercase tracking-wide text-ink-secondary">{ar ? "رمز التحقق" : fr ? "Code de vérification" : "Verification code"}</p><p className="mt-1 font-mono text-small text-ink">{c.code}</p></div>
            </div>
            <p className="mt-6 break-all text-caption text-ink-secondary">{ar ? "تحقّق: " : fr ? "Vérifier : " : "Verify: "}{url}</p>
            {c.revoked && <p className="mt-4 font-semibold uppercase tracking-widest text-status-error">{ar ? "ملغاة" : fr ? "Révoqué" : "Revoked"}</p>}
          </article>

          <div className="flex flex-wrap items-center gap-3 print:hidden">
            {!c.revoked && <Button variant="secondary" onClick={() => window.print()}><Printer aria-hidden className="size-4" />{ar ? "اطبع أو احفظ بصيغة PDF" : fr ? "Imprimer ou enregistrer en PDF" : "Print or save as PDF"}</Button>}
            <Link to={to("certificates")} className="link inline-flex items-center gap-1 text-small"><Award aria-hidden className="size-4" />{ar ? "التحقق من شهادة أخرى" : fr ? "Vérifier un autre certificat" : "Verify another certificate"}</Link>
          </div>
          {c.revoked && <p className="flex items-center gap-2 text-small text-ink-secondary print:hidden"><ShieldAlert aria-hidden className="size-4" />{ar ? "لأي سؤال، تواصل مع فريق AGAC." : fr ? "Pour toute question, contactez l'équipe AGAC." : "For any question, contact the AGAC team."}</p>}
        </div>
      </Section>
    </>
  );
}
