import { ArrowRight } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { UI } from "@/content/ui";
import { CHAIN, PILLARS } from "@/content/pillars";
import { ButtonLink, Notice, PageHeader, Section, SectionHeader } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { ArchitectureLoop } from "@/components/ArchitectureLoop";

const A = {
  title: { fr: "À propos de l'AGAC", en: "About AGAC", ar: "عن AGAC" },
  lead: {
    fr: "L'Académie de Gouvernance et d'Activisme Climatique forme et accompagne une nouvelle génération de leaders climatiques africains, en commençant par le Tchad.",
    en: "The Academy of Climate Governance and Activism trains and supports a new generation of African climate leaders, starting in Chad.", ar: "تدرّب أكاديمية الحوكمة والنضال المناخي جيلًا جديدًا من القادة المناخيين الأفارقة وترافقه، بدءًا من تشاد.",
  },
  blocks: [
    { h: { fr: "Mission", en: "Mission", ar: "الرسالة" }, b: { fr: "Donner à la jeunesse africaine les connaissances, les compétences et les réseaux nécessaires pour participer à la gouvernance climatique et transformer les systèmes.", en: "Equip African youth with the knowledge, skills and networks needed to take part in climate governance and transform systems.", ar: "تزويد الشباب الأفريقي بالمعارف والمهارات والشبكات اللازمة للمشاركة في الحوكمة المناخية وتحويل الأنظمة." } },
    { h: { fr: "Vision", en: "Vision", ar: "الرؤية" }, b: { fr: "Une gouvernance climatique africaine fondée sur des données fiables, portée par des leaders formés et connectés.", en: "African climate governance grounded in reliable evidence and led by trained, connected leaders.", ar: "حوكمة مناخية أفريقية قائمة على أدلة موثوقة، يقودها قادة مدرَّبون ومترابطون." } },
    { h: { fr: "Approche", en: "Approach", ar: "المقاربة" }, b: { fr: "Relier preuves, connaissances, compétences, leadership, collaboration et solutions, avec rigueur et transparence sur ce qui est mesuré.", en: "Connect evidence, knowledge, skills, leadership, collaboration and solutions, with rigour and transparency about what is measured.", ar: "الربط بين الأدلة والمعرفة والمهارات والقيادة والتعاون والحلول، بصرامة وشفافية حول ما يُقاس." } },
    { h: { fr: "Ambition régionale", en: "Regional ambition", ar: "الطموح الإقليمي" }, b: { fr: "Le Tchad d'abord, puis le Sahel, l'Afrique francophone et le continent. Chaque étape est annoncée lorsqu'elle devient réelle.", en: "Chad first, then the Sahel, Francophone Africa and the continent. Each stage is announced once it becomes real.", ar: "تشاد أولًا، ثم الساحل وأفريقيا الناطقة بالفرنسية والقارة. تُعلَن كل مرحلة حين تصبح واقعًا." } },
  ],
  distinction: { fr: "L'institution et le produit", en: "The institution and the product", ar: "المؤسسة والمنتج" },
  distinctionBody: {
    fr: "L'AGAC est l'institution. AGAC Intelligence est l'infrastructure numérique qu'elle développe pour connecter ses programmes. Les informations historiques (fondation, gouvernance, statut juridique) seront ajoutées sur la base des documents officiels de l'AGAC.",
    en: "AGAC is the institution. AGAC Intelligence is the digital infrastructure it is building to connect its programmes. Historical details (founding, governance, legal status) will be added from AGAC's official documents.", ar: "AGAC هي المؤسسة. AGAC Intelligence هي البنية الرقمية التي تبنيها لربط برامجها. ستُضاف التفاصيل التاريخية (التأسيس، الحوكمة، الوضع القانوني) من الوثائق الرسمية لـ AGAC.",
  },
  programmes: { fr: "Programmes", en: "Programmes", ar: "البرامج" },
};

export default function About() {
  const { t, to, lang } = useLocale();
  return (
    <>
      <Seo title={t(A.title)} description={t(A.lead)} />
      <PageHeader scene="sahel" eyebrow={t(UI.institution)} title={t(A.title)} lead={t(A.lead)} />
      <Section>
        <div className="grid gap-px overflow-hidden rounded-lg border hairline bg-line-subtle md:grid-cols-2">
          {A.blocks.map((b, i) => (
            <div key={i} className="space-y-2 bg-surface-elevated p-8">
              <h2 className="text-h3">{t(b.h)}</h2>
              <p className="text-ink-secondary">{t(b.b)}</p>
            </div>
          ))}
        </div>
        <Notice tone="info" title={t(A.distinction)} className="mt-8">{t(A.distinctionBody)}</Notice>
      </Section>
      <ArchitectureLoop />
      <Section tone="sand">
        <SectionHeader title={t(A.programmes)} lead={lang === "ar" ? "سلسلة القيمة: " + CHAIN.map(t).join(" ← ") : lang === "fr" ? "Chaîne de valeur : " + CHAIN.map(t).join(" → ") : "Value chain: " + CHAIN.map(t).join(" → ")} />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-lg bg-canopy p-8 text-ivory on-dark">
            <p className="eyebrow">2025</p>
            <h3 className="text-h2 text-ivory">{lang === "ar" ? "أكاديمية AGAC 2025" : lang === "fr" ? "Académie AGAC 2025" : "AGAC Academy 2025"}</h3>
            <p className="text-ink-inverse-muted">{lang === "ar" ? "ثمانية أسابيع من التعلّم عن بُعد في الحوكمة والنضال المناخي." : lang === "fr" ? "Huit semaines de formation en ligne consacrées à la gouvernance et à l'activisme climatiques." : "Eight weeks of online learning on climate governance and activism."}</p>
            <ButtonLink to={to("archive")} variant="inverse" className="mt-2">{lang === "ar" ? "عرض الأرشيف" : lang === "fr" ? "Voir l'archive" : "View the archive"}<ArrowRight aria-hidden className="size-4" /></ButtonLink>
          </div>
          <div className="space-y-3 rounded-lg border hairline bg-surface-elevated p-8">
            <p className="eyebrow">{lang === "ar" ? "البنية التحتية" : lang === "fr" ? "Infrastructure" : "Infrastructure"}</p>
            <h3 className="text-h2">AGAC Intelligence</h3>
            <p className="text-ink-secondary">{PILLARS.map((p) => t(p.name)).join(" · ")}</p>
            <ButtonLink to={to("explore")} variant="secondary" className="mt-2">{t(UI.explore)}<ArrowRight aria-hidden className="size-4" /></ButtonLink>
          </div>
        </div>
      </Section>
    </>
  );
}
