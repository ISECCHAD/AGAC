import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { fmtNumber } from "@/i18n/locale";
import { CATEGORY_LABEL, type EditionId, type PartnerCategory } from "@/content/partners.seed";
import { EmptyState, Notice, PageHeader, Section } from "@/components/ui";
import { PartnerCard, PartnerListState } from "@/components/partners";
import { Stagger } from "@/components/motion";
import { Seo } from "@/components/layout/Seo";
import { partnerStore, usePartners } from "@/lib/partnerStore";
import { cn } from "@/lib/cn";

export const PARTNERS_INTRO = {
  fr: "L'édition 2025 de l'Académie de Gouvernance et d'Activisme Climatique a bénéficié de l'engagement, de l'expertise et des contributions de différents acteurs institutionnels, techniques et académiques. L'AGAC exprime sa reconnaissance à l'ensemble des organisations et personnes ayant contribué à cette initiative et à la mobilisation d'une nouvelle génération de leaders climatiques africains.",
  en: "The 2025 edition of the Académie de Gouvernance et d'Activisme Climatique (AGAC), an initiative of ISEC CHAD, benefited from the commitment, expertise and contributions of various institutional, technical and academic stakeholders. AGAC extends its sincere appreciation to all organisations and individuals who contributed to this initiative and to the mobilisation of a new generation of African climate leaders.", ar: "استفادت دورة 2025 من أكاديمية الحوكمة والنضال المناخي من التزام جهات فاعلة مؤسسية وتقنية وأكاديمية متعددة وخبراتها ومساهماتها. وتعرب AGAC عن خالص تقديرها لجميع المنظمات والأفراد الذين أسهموا في هذه المبادرة وفي تعبئة جيل جديد من القادة المناخيين الأفارقة.",
};

const EDITIONS: { id: EditionId; label: string; available: boolean }[] = [
  { id: "2025", label: "AGAC 2025", available: true },
  { id: "2026", label: "AGAC 2026", available: false },
];

export default function Partners() {
  const { t, lang } = useLocale();
  const store = usePartners();
  const [edition, setEdition] = useState<EditionId>("2025");
  const [cat, setCat] = useState<PartnerCategory | "all" | "undocumented">("all");
  const [q, setQ] = useState("");
  const all = partnerStore.publishedFor(edition);
  const usedCats = useMemo(() => {
    const s = new Set<PartnerCategory>();
    all.forEach((p) => p.editions.find((e) => e.edition === edition && e.contributionDocumented)?.categories.forEach((c) => s.add(c)));
    return [...s];
  }, [all, edition]);
  const list = all.filter((p) => {
    const link = p.editions.find((e) => e.edition === edition)!;
    const okCat = cat === "all" || (cat === "undocumented" ? !link.contributionDocumented : link.contributionDocumented && link.categories.includes(cat));
    const okQ = !q.trim() || (p.name.fr + " " + p.name.en + " " + (p.shortName ?? "")).toLowerCase().includes(q.trim().toLowerCase());
    return okCat && okQ;
  });
  const title = lang === "ar" ? "شركاؤنا في AGAC 2025" : lang === "fr" ? "Nos partenaires AGAC 2025" : "Our AGAC 2025 partners";
  const chip = (on: boolean) => cn("rounded-full border px-3 py-1 text-caption font-medium", on ? "border-canopy bg-canopy text-ivory" : "border-line-strong/60 bg-surface-elevated hover:border-canopy");

  return (
    <>
      <Seo title={title} description={t(PARTNERS_INTRO).slice(0, 155)} />
      <PageHeader scene="futures" eyebrow={lang === "ar" ? "شركاء مؤسسيون" : lang === "fr" ? "Partenaires institutionnels" : "Institutional partners"} title={title}>
        <blockquote className="max-w-measure border-s-2 border-leaf ps-5 text-body-lg text-ink-secondary">{t(PARTNERS_INTRO)}</blockquote>
      </PageHeader>

      <Section tone="white" className="!pt-10">
        <div className="mb-12 flex flex-col gap-5">
          <div role="tablist" aria-label={lang === "ar" ? "الدورة" : lang === "fr" ? "Édition" : "Edition"} className="flex gap-1 self-start rounded-md border hairline bg-surface-elevated p-1">
            {EDITIONS.map((e) => (
              <button key={e.id} role="tab" type="button" aria-selected={edition === e.id} disabled={!e.available}
                onClick={() => { setEdition(e.id); setCat("all"); }}
                className={cn("rounded px-3 py-1.5 text-small font-medium", edition === e.id ? "bg-canopy text-ivory" : "text-ink-secondary hover:text-canopy", !e.available && "cursor-not-allowed opacity-60")}>
                {e.label}{!e.available && <span className="ms-1 text-caption">({lang === "ar" ? "قادمة" : lang === "fr" ? "à venir" : "upcoming"})</span>}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2" role="group" aria-label={lang === "ar" ? "الفئة" : lang === "fr" ? "Catégorie" : "Category"}>
              <button type="button" aria-pressed={cat === "all"} className={chip(cat === "all")} onClick={() => setCat("all")}>{lang === "ar" ? "الكل" : lang === "fr" ? "Toutes" : "All"}</button>
              {usedCats.map((c) => <button key={c} type="button" aria-pressed={cat === c} className={chip(cat === c)} onClick={() => setCat(c)}>{t(CATEGORY_LABEL[c])}</button>)}
              <button type="button" aria-pressed={cat === "undocumented"} className={chip(cat === "undocumented")} onClick={() => setCat("undocumented")}>{lang === "ar" ? "الفئة قيد التوثيق" : lang === "fr" ? "Catégorie en cours de documentation" : "Category being documented"}</button>
            </div>
            <label className="relative block lg:w-72">
              <span className="sr-only">{lang === "ar" ? "البحث في الشركاء" : lang === "fr" ? "Rechercher un partenaire" : "Search partners"}</span>
              <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-secondary" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={lang === "ar" ? "البحث في الشركاء" : lang === "fr" ? "Rechercher un partenaire" : "Search partners"}
                className="h-10 w-full rounded-md border border-line-strong bg-surface-elevated ps-9 pe-3 text-small placeholder:text-ink-secondary/80" />
            </label>
          </div>
          <p className="text-small text-ink-secondary" aria-live="polite"><span className="font-semibold text-ink tabular">{fmtNumber(list.length, lang)}</span> {lang === "ar" ? "منظمة (منظمات)" : lang === "fr" ? "organisation(s)" : "organisation(s)"}</p>
        </div>

        <h2 className="sr-only">{lang === "ar" ? "دليل الشركاء" : lang === "fr" ? "Annuaire des partenaires" : "Partner directory"}</h2>
        {store.status !== "ready" ? (
          <PartnerListState status={store.status} error={store.error} onRetry={() => partnerStore.reload()} />
        ) : list.length ? (
          <>
            <Stagger as="ul" step={45} key={edition + cat + q} className="grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-16 lg:grid-cols-5">{list.map((p) => <li key={p.id}><PartnerCard partner={p} /></li>)}</Stagger>
            <p className="mt-14 text-center text-caption text-ink-secondary">{lang === "ar" ? "طبيعة كل تعاون قيد التوثيق." : lang === "fr" ? "La nature de chaque collaboration est en cours de documentation." : "The nature of each collaboration is being documented."}</p>
          </>
        ) : (
          <EmptyState title={lang === "ar" ? "لا يوجد شريك مطابق" : lang === "fr" ? "Aucun partenaire ne correspond" : "No partner matches"}>{lang === "ar" ? "عدّل البحث أو المرشّح." : lang === "fr" ? "Modifiez la recherche ou le filtre." : "Adjust the search or filter."}</EmptyState>
        )}

        <Notice tone="integrity" className="mt-12" title={lang === "ar" ? "ملاحظة شفافية" : lang === "fr" ? "Note de transparence" : "Transparency note"}>
          {lang === "ar" ? "لا تُنشر إلا السجلات المُصادَق عليها. لا تُعرض فئة كل منظمة ومساهمتها إلا بعد توثيقها. لا تُعامَل المشاركة ومداخلات الخبراء والدعم المؤسسي والمساعدة التقنية والدعم المالي على أنها متكافئة. مشاركة ممثلي الوزارات لا تشكّل شراكة. تُعرض الشعارات دون تعديل وتبقى ملكًا لأصحابها." : lang === "fr"
            ? "Seules les fiches validées sont publiées. La catégorie et la contribution de chaque organisation ne sont affichées qu'une fois documentées. La participation, l'intervention d'experts, l'appui institutionnel, l'assistance technique et le soutien financier ne sont pas considérés comme équivalents. La participation de représentants ministériels ne vaut pas partenariat. Les logos sont reproduits sans modification et restent la propriété de leurs détenteurs."
            : "Only validated records are published. Each organisation's category and contribution are shown only once documented. Participation, expert speaking, institutional support, technical assistance and financial support are not treated as equivalent. Participation by ministry representatives does not constitute a partnership. Logos are reproduced unaltered and remain the property of their owners."}
        </Notice>
      </Section>
    </>
  );
}
