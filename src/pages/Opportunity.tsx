import { field } from "@/i18n/field";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { GEO, LANG_NAME, OPP_KIND, THEMES, labelOf } from "@/content/library";
import { useAsync } from "@/lib/content";
import { deadlineState, innovationApi } from "@/lib/innovation";
import { pick } from "@/lib/learning";
import { useAuth } from "@/lib/auth";
import { ButtonLink, DefinitionRow, EmptyState, Section, Tag, btn } from "@/components/ui";
import { RichText } from "@/components/RichText";
import { Seo } from "@/components/layout/Seo";
import { DeadlineBadge, FundStatusNotice, SaveButton, fmtDate } from "./Innovation";
import { LoadError } from "./News";
import { PageLoading } from "./PageLoading";

export default function OpportunityPage() {
  const { slug = "" } = useParams();
  const { to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const uid = auth.session?.user.id ?? null;
  const res = useAsync(() => innovationApi.opportunity(slug), [slug]);
  const [saved, setSaved] = useState(false);
  const o = res.data;
  useEffect(() => { if (!uid || !o) { setSaved(false); return; } innovationApi.savedIds(uid).then((ids) => setSaved(ids.includes(o.id)), () => setSaved(false)); }, [uid, o]);

  const back = <ButtonLink to={to("innovation")} variant="ghost" size="sm"><ArrowLeft aria-hidden className="size-4" />{ar ? "جميع الفرص" : fr ? "Toutes les opportunités" : "All opportunities"}</ButtonLink>;
  if (res.status === "loading") return <PageLoading />;
  if (res.status === "unavailable") return <Section><div className="max-w-lg space-y-4">{back}<EmptyState titleAs="h1" title={ar ? "الدليل غير متصل" : fr ? "Annuaire non connecté" : "Directory not connected"}>{ar ? "ستظهر الفرص حين يعمل الخادم." : fr ? "Les opportunités s'afficheront lorsque le serveur sera en service." : "Opportunities will appear once the server is live."}</EmptyState></div></Section>;
  if (res.status === "error") return <Section><LoadError error={res.error} onRetry={res.reload} /></Section>;
  if (!o) return <Section><Seo title="404" /><div className="max-w-lg space-y-4">{back}<EmptyState titleAs="h1" title={ar ? "الفرصة غير موجودة" : fr ? "Opportunité introuvable" : "Opportunity not found"}>{ar ? "هذه الفرصة غير موجودة أو غير منشورة." : fr ? "Cette opportunité n'existe pas ou n'est pas publiée." : "This opportunity does not exist or is not published."}</EmptyState></div></Section>;

  const title = pick(o, lang);
  const summary = field(o, "summary", lang).text;
  const elig = field(o, "eligibility", lang).text;
  const eligLang = field(o, "eligibility", lang).lang;
  const closed = deadlineState(o) === "closed";

  return (
    <>
      <Seo title={title.text} description={summary?.slice(0, 155) ?? undefined} />
      <Section className="!pt-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
          <div className="min-w-0">
            {back}
            <div className="mt-6 flex flex-wrap gap-2"><Tag tone="climate">{labelOf(OPP_KIND, o.kind, lang)}</Tag>{o.themes.map((k) => <Tag key={k} tone="water">{labelOf(THEMES, k, lang)}</Tag>)}</div>
            <h1 className="mt-3 text-h1" lang={title.lang}>{title.text}</h1>
            <p className="mt-2 text-lead font-medium text-ink-secondary">{o.organiser}</p>
            {summary && <p className="mt-4 max-w-prose text-body">{summary}</p>}
            {elig && (<>
              <h2 className="mb-3 mt-10 text-h2">{ar ? "شروط الأهلية" : fr ? "Conditions d'éligibilité" : "Eligibility"}</h2>
              <RichText source={elig} lang={eligLang} className="max-w-prose space-y-3 text-body" />
            </>)}
            <div className="mt-10 max-w-prose"><FundStatusNotice /></div>
          </div>
          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start" aria-label={ar ? "الترشّح والتفاصيل" : fr ? "Candidature et informations" : "Application and details"}>
            <div className="space-y-4 rounded-lg border hairline bg-surface-elevated p-5">
              <DeadlineBadge o={o} />
              {o.official_url && !closed && (
                <a href={o.official_url} target="_blank" rel="noopener noreferrer" className={btn("primary", "md") + " w-full justify-center"}>
                  {ar ? "الترشّح على الموقع الرسمي" : fr ? "Candidater sur le site officiel" : "Apply on the official site"}<ExternalLink aria-hidden className="size-4" /><span className="sr-only">{ar ? "(علامة تبويب جديدة)" : fr ? "(nouvel onglet)" : "(new tab)"}</span>
                </a>
              )}
              {o.official_url && closed && <a href={o.official_url} target="_blank" rel="noopener noreferrer" className="link text-small">{ar ? "الصفحة الرسمية (مغلقة)" : fr ? "Page officielle (clôturé)" : "Official page (closed)"}<span className="sr-only">{ar ? " (علامة تبويب جديدة)" : fr ? " (nouvel onglet)" : " (new tab)"}</span></a>}
              <SaveButton o={o} saved={saved} onChange={setSaved} />
              <dl>
                <DefinitionRow term={ar ? "الجهة المنظِّمة" : fr ? "Organisme" : "Organiser"}>{o.organiser}</DefinitionRow>
                {o.geographies.length > 0 && <DefinitionRow term={ar ? "المنطقة" : fr ? "Zone" : "Region"}>{o.geographies.map((g) => labelOf(GEO, g, lang)).join(", ")}</DefinitionRow>}
                {o.languages.length > 0 && <DefinitionRow term={ar ? "لغة الترشّح (اللغات)" : fr ? "Langue(s) de candidature" : "Application language(s)"}>{o.languages.map((l) => labelOf(LANG_NAME, l, lang)).join(", ")}</DefinitionRow>}
                {o.source_checked_on && <DefinitionRow term={ar ? "تم التحقق في" : fr ? "Vérifié le" : "Checked on"}>{fmtDate(o.source_checked_on, lang)}{ar ? " (الصفحة الرسمية)" : fr ? " (page officielle)" : " (official page)"}</DefinitionRow>}
              </dl>
              <p className="text-caption text-ink-secondary">{ar ? "شروط الصفحة الرسمية وتواريخها هي المرجع. تحقّق منها قبل الترشّح." : fr ? "Les conditions et dates de la page officielle font foi. Vérifiez-les avant de candidater." : "The official page's conditions and dates are authoritative. Check them before applying."}</p>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
