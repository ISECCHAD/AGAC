import { BadgeCheck, ChevronRight, ExternalLink, Target } from "lucide-react";
import { field } from "@/i18n/field";
import { useLocale } from "@/i18n/LocaleContext";
import { intlLocale, type L, type Locale } from "@/i18n/locale";
import { useAsync } from "@/lib/content";
import { isValueVerified, resultsApi, shownBaseline, shownTarget, shownValue, type Frequency, type ResultsIndicator, type ResultsLevel } from "@/lib/results";
import { DefinitionRow, EmptyState, Tag } from "@/components/ui";
import { ListSkeleton, LoadError } from "@/pages/News";

export const LEVEL: Record<ResultsLevel, L> = {
  output: { fr: "Réalisations", en: "Outputs", ar: "المخرجات" },
  outcome: { fr: "Effets", en: "Outcomes", ar: "النتائج المباشرة" },
  impact: { fr: "Impact", en: "Impact", ar: "الأثر" },
};
export const LEVEL_ONE: Record<ResultsLevel, L> = {
  output: { fr: "Réalisation", en: "Output", ar: "مخرَج" },
  outcome: { fr: "Effet", en: "Outcome", ar: "نتيجة مباشرة" },
  impact: { fr: "Impact", en: "Impact", ar: "أثر" },
};
export const LEVEL_HINT: Record<ResultsLevel, L> = {
  output: { fr: "Ce que l'Académie produit directement : sessions tenues, personnes formées, ressources publiées. Ce sont des décomptes d'activité.", en: "What the Academy delivers directly: sessions held, people trained, resources published. These are activity counts.", ar: "ما تنتجه الأكاديمية مباشرة: جلسات منعقدة، أشخاص مدرَّبون، موارد منشورة. هي إحصاءات للأنشطة." },
  outcome: { fr: "Les changements chez les participants et leurs organisations : compétences appliquées, projets lancés, prises de position. Ils se mesurent après coup, par une enquête ou une évaluation.", en: "Changes among participants and their organisations: skills applied, projects started, positions taken. They are measured afterwards, through a survey or an evaluation.", ar: "التغيّرات لدى المشاركين ومنظماتهم: مهارات مطبَّقة، مشاريع منطلقة، مواقف معلنة. تُقاس لاحقًا عبر استبيان أو تقييم." },
  impact: { fr: "Les changements durables auxquels l'Académie contribue, avec d'autres acteurs. Ils demandent une évaluation indépendante.", en: "Lasting changes the Academy contributes to, alongside other actors. They require an independent evaluation.", ar: "التغيّرات الدائمة التي تُسهم فيها الأكاديمية إلى جانب فاعلين آخرين. تتطلّب تقييمًا مستقلًا." },
};
export const FREQUENCY: Record<Frequency, L> = {
  per_edition: { fr: "À chaque édition", en: "Each edition", ar: "في كل دورة" },
  annual: { fr: "Annuelle", en: "Annual", ar: "سنوية" },
  semiannual: { fr: "Semestrielle", en: "Every six months", ar: "نصف سنوية" },
  quarterly: { fr: "Trimestrielle", en: "Quarterly", ar: "فصلية" },
};
const LEVELS: ResultsLevel[] = ["output", "outcome", "impact"];

const tx = (lang: Locale, fr: string, en: string, ar: string) => (lang === "ar" ? ar : lang === "fr" ? fr : en);
const fmtDate = (iso: string, lang: Locale) => new Intl.DateTimeFormat(intlLocale(lang), { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));

/** Results framework: the results chain, the publication rules, then the published indicators by level. */
export function ResultsFrameworkSection() {
  const { t, lang } = useLocale();
  const rules = [
    tx(lang, "Une cible n'apparaît qu'une fois validée par ISEC CHAD, avec l'instance qui l'a validée et la date. Sinon, elle est indiquée « à définir ».", "A target appears only once validated by ISEC CHAD, with the body that validated it and the date. Otherwise it is shown as “to be set”.", "لا يظهر الهدف إلا بعد أن تصادق عليه ISEC CHAD، مع الجهة التي صادقت عليه والتاريخ. وإلا يُشار إليه بعبارة «قيد التحديد»."),
    tx(lang, "Une base de référence ou une valeur n'apparaît qu'avec sa période et sa source.", "A baseline or a value appears only with its period and its source.", "لا يظهر خط الأساس أو القيمة إلا مع الفترة والمصدر."),
    tx(lang, "Un effet ou un impact n'est publié que vérifié de façon indépendante, avec l'organisme vérificateur et un document public.", "An outcome or impact is published only when independently verified, with the verifying organisation and a public document.", "لا تُنشر نتيجة مباشرة أو أثر إلا بعد تحقق مستقل، مع الجهة المتحقِّقة ووثيقة منشورة."),
    tx(lang, "Une réalisation peut être publiée comme « déclarée » : elle est alors signalée comme telle.", "An output may be published as “declared”: it is then labelled as such.", "يمكن نشر المخرَج بوصفه «مُصرَّحًا به»، ويُشار إليه حينها بذلك."),
  ];
  return (
    <div className="space-y-12">
      <div>
        <h3 className="mb-4 text-h3">{tx(lang, "La chaîne de résultats", "The results chain", "سلسلة النتائج")}</h3>
        <ol className="grid gap-4 md:grid-cols-3" data-results-chain>
          {LEVELS.map((l, i) => (
            <li key={l} className="relative rounded-lg border hairline bg-surface-elevated p-5">
              <p className="font-mono text-caption text-ink-secondary">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-1 font-display text-body-lg font-semibold">{t(LEVEL[l])}</p>
              <p className="mt-2 text-small text-ink-secondary">{t(LEVEL_HINT[l])}</p>
              {i < 2 && <ChevronRight aria-hidden className="absolute -end-3.5 top-1/2 hidden size-5 -translate-y-1/2 rounded-full bg-surface text-moss-ink md:block" />}
            </li>
          ))}
        </ol>
      </div>
      <div>
        <h3 className="mb-4 text-h3">{tx(lang, "Règles de publication", "Publication rules", "قواعد النشر")}</h3>
        <ul className="max-w-prose space-y-2 text-small">
          {rules.map((r, i) => <li key={i} className="flex gap-3"><BadgeCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-moss-ink" />{r}</li>)}
        </ul>
      </div>
      <div>
        <h3 className="mb-4 text-h3">{tx(lang, "Indicateurs", "Indicators", "المؤشرات")}</h3>
        <IndicatorList />
      </div>
    </div>
  );
}

function IndicatorList() {
  const { t, lang } = useLocale();
  const res = useAsync(() => resultsApi.publicIndicators(), []);
  if (res.status === "unavailable") {
    return (
      <EmptyState icon={Target} title={tx(lang, "Cadre de résultats non connecté", "Results framework not connected", "إطار النتائج غير متصل")}>
        {tx(lang, "Les indicateurs s'afficheront ici lorsque ISEC CHAD les aura définis et que le serveur de l'infrastructure sera en service. Aucun indicateur ni chiffre fictif n'est présenté.",
          "Indicators will appear here once ISEC CHAD has defined them and the infrastructure server is live. No placeholder indicator or figure is shown.",
          "ستظهر المؤشرات هنا حين تحدّدها ISEC CHAD ويعمل خادم البنية التحتية. لا يُعرض أي مؤشر أو رقم وهمي.")}
      </EmptyState>
    );
  }
  if (res.status === "loading") return <ListSkeleton />;
  if (res.status === "error") return <LoadError error={res.error} onRetry={res.reload} />;
  const all = res.data ?? [];
  if (!all.length) {
    return (
      <EmptyState icon={Target} title={tx(lang, "Aucun indicateur publié pour le moment", "No indicators published yet", "لم يُنشر أي مؤشر بعد")}>
        {tx(lang, "Les indicateurs, leurs cibles et les équipes responsables sont en cours de définition par ISEC CHAD.", "Indicators, their targets and the responsible teams are being defined by ISEC CHAD.", "تعمل ISEC CHAD على تحديد المؤشرات وأهدافها والفرق المسؤولة عنها.")}
      </EmptyState>
    );
  }
  return (
    <div className="space-y-10">
      {LEVELS.map((l) => {
        const list = all.filter((i) => i.level === l);
        return (
          <section key={l} aria-labelledby={`niveau-${l}`} data-level={l}>
            <h4 id={`niveau-${l}`} className="mb-3 flex items-baseline gap-2 font-display text-body-lg font-semibold">{t(LEVEL[l])}<span className="text-caption font-normal text-ink-secondary">({list.length})</span></h4>
            {list.length === 0
              ? <p className="rounded-md border border-dashed border-line-strong/60 p-4 text-small text-ink-secondary">{tx(lang, "Aucun indicateur publié à ce niveau.", "No indicator published at this level.", "لا يوجد مؤشر منشور في هذا المستوى.")}</p>
              : <ul className="space-y-3">{list.map((i) => <IndicatorCard key={i.id} i={i} />)}</ul>}
          </section>
        );
      })}
    </div>
  );
}

function IndicatorCard({ i }: { i: ResultsIndicator }) {
  const { t, lang } = useLocale();
  const nf = new Intl.NumberFormat(intlLocale(lang), { maximumFractionDigits: 2 });
  const name = field(i, "name", lang), def = field(i, "definition", lang), unit = field(i, "unit", lang), method = field(i, "method", lang);
  const u = unit.text ? <span lang={unit.lang}> {unit.text}</span> : null;
  const target = shownTarget(i), baseline = shownBaseline(i), value = shownValue(i), verified = value && isValueVerified(i);
  const toBeSet = <span className="text-ink-secondary">{tx(lang, "À définir", "To be set", "قيد التحديد")}</span>;
  const external = (href: string, label: string) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1">{label}<ExternalLink aria-hidden className="size-3" /><span className="sr-only">{tx(lang, "(nouvel onglet)", "(new tab)", "(علامة تبويب جديدة)")}</span></a>
  );
  return (
    <li data-indicator={i.code}>
      <details className="group rounded-lg border hairline bg-surface-elevated">
        <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-3 gap-y-2 p-4">
          <span className="font-mono text-caption text-ink-secondary">{i.code}</span>
          <span className="min-w-0 flex-1 font-medium" lang={name.lang}>{name.text}</span>
          <span className="flex flex-wrap gap-1.5">
            <Tag>{target ? `${tx(lang, "Cible", "Target", "الهدف")} ${i.target_year} : ${nf.format(i.target_value!)}${unit.text ? " " + unit.text : ""}` : tx(lang, "Cible à définir", "Target to be set", "الهدف قيد التحديد")}</Tag>
            {value && <Tag>{verified ? tx(lang, "Valeur vérifiée", "Verified value", "قيمة مُتحقَّق منها") : tx(lang, "Valeur déclarée", "Declared value", "قيمة مُصرَّح بها")}</Tag>}
          </span>
        </summary>
        <dl className="px-4 pb-4">
          <DefinitionRow term={tx(lang, "Niveau", "Level", "المستوى")}>{t(LEVEL_ONE[i.level])}</DefinitionRow>
          <DefinitionRow term={tx(lang, "Définition", "Definition", "التعريف")}><span lang={def.lang}>{def.text}</span></DefinitionRow>
          <DefinitionRow term={tx(lang, "Unité", "Unit", "الوحدة")}><span lang={unit.lang}>{unit.text}</span></DefinitionRow>
          <DefinitionRow term={tx(lang, "Calcul et vérification", "Calculation and verification", "الحساب والتحقق")}><span lang={method.lang}>{method.text}</span></DefinitionRow>
          <DefinitionRow term={tx(lang, "Source des données", "Data source", "مصدر البيانات")}>{i.data_source?.trim() || toBeSet}</DefinitionRow>
          <DefinitionRow term={tx(lang, "Fréquence", "Frequency", "التواتر")}>{i.frequency ? t(FREQUENCY[i.frequency]) : toBeSet}</DefinitionRow>
          <DefinitionRow term={tx(lang, "Responsable", "Responsible", "الجهة المسؤولة")}>{i.owner}</DefinitionRow>
          <DefinitionRow term={tx(lang, "Base de référence", "Baseline", "خط الأساس")}>
            {baseline ? <><span className="tabular">{nf.format(i.baseline_value!)}</span>{u} ({i.baseline_year})<span className="block text-caption text-ink-secondary">{tx(lang, "Source", "Source", "المصدر")} : {i.baseline_source}</span></> : toBeSet}
          </DefinitionRow>
          <DefinitionRow term={tx(lang, "Cible", "Target", "الهدف")}>
            {target ? <><span className="tabular">{nf.format(i.target_value!)}</span>{u} ({i.target_year})<span className="block text-caption text-ink-secondary">{tx(lang, "Validée par", "Validated by", "صادقت عليه")} {i.target_validated_by}, {fmtDate(i.target_validated_on!, lang)}</span></> : toBeSet}
          </DefinitionRow>
          <DefinitionRow term={tx(lang, "Dernière valeur", "Latest value", "آخر قيمة")}>
            {value ? (
              <>
                <span className="tabular">{nf.format(i.latest_value!)}</span>{u}
                <span className="block text-caption text-ink-secondary">{tx(lang, "Période", "Period", "الفترة")} : {i.value_period_start
                  ? tx(lang, `du ${fmtDate(i.value_period_start, lang)} au ${fmtDate(i.value_period_end!, lang)}`, `${fmtDate(i.value_period_start, lang)} to ${fmtDate(i.value_period_end!, lang)}`, `من ${fmtDate(i.value_period_start, lang)} إلى ${fmtDate(i.value_period_end!, lang)}`)
                  : tx(lang, `jusqu'au ${fmtDate(i.value_period_end!, lang)}`, `to ${fmtDate(i.value_period_end!, lang)}`, `حتى ${fmtDate(i.value_period_end!, lang)}`)}. {tx(lang, "Source", "Source", "المصدر")} : {i.value_source}</span>
                <span className="mt-1 block text-caption">
                  {verified
                    ? <>{tx(lang, "Vérifiée par", "Verified by", "تحقّقت منها")} {i.verified_by}, {fmtDate(i.verified_on!, lang)}. {external(i.evidence_url!, tx(lang, "Document de preuve", "Evidence document", "وثيقة الدليل"))}</>
                    : tx(lang, "Déclarée par ISEC CHAD, non vérifiée de façon indépendante.", "Declared by ISEC CHAD, not independently verified.", "مُصرَّح بها من ISEC CHAD، دون تحقق مستقل.")}
                </span>
              </>
            ) : <span className="text-ink-secondary">{tx(lang, "Aucune valeur publiée", "No value published", "لا توجد قيمة منشورة")}</span>}
          </DefinitionRow>
        </dl>
      </details>
    </li>
  );
}
