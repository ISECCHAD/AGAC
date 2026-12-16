import { Info } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { Button, EmptyState, Notice, PageHeader, Section, StatusPill, Tag } from "@/components/ui";
import { PillarGlyph } from "@/components/viz/Topo";
import { Counter, Reveal, SplitWords, Stagger, Typewriter } from "@/components/motion";
import { Seo } from "@/components/layout/Seo";
import { UI, type FeatureStatus } from "@/content/ui";

// Contrast measured with the WCAG 2.x relative-luminance formula (see src/styles/tokens.css).
const SWATCHES: { group: string; items: { name: string; hex: string; token: string; dark?: boolean; use: string; cr?: string }[] }[] = [
  { group: "Primary", items: [
    { name: "Canopy Green", hex: "#123B2A", token: "brand-primary", dark: true, use: "Identity, hero, primary actions", cr: "11.7:1 on Ivory" },
    { name: "Forest Green", hex: "#1E5631", token: "brand-secondary", dark: true, use: "Hover, success, links", cr: "8.1:1" },
    { name: "Moss Green", hex: "#5F7D4E", token: "data-vegetation", dark: true, use: "Vegetation data, large text only", cr: "4.3:1, large text" },
  ] },
  { group: "Secondary", items: [
    { name: "Leaf Green", hex: "#A8C686", token: "none", use: "Accents on Canopy only", cr: "6.6:1 on Canopy" },
    { name: "Water Teal", hex: "#2F7F78", token: "data-water", dark: true, use: "Water data, large text only", cr: "4.4:1, large text" },
    { name: "Soft Lime", hex: "#D7E8A4", token: "brand-accent", use: "Highlights on Canopy, never text on light", cr: "9.5:1 on Canopy" },
  ] },
  { group: "Neutral", items: [
    { name: "Sahel Sand", hex: "#E9E2D0", token: "surface-secondary", use: "Editorial bands" },
    { name: "Ivory Mist", hex: "#F7F8F2", token: "surface-primary", use: "Default page surface" },
    { name: "Earth Graphite", hex: "#17221C", token: "text-primary", dark: true, use: "Text, analytical UI", cr: "15.3:1" },
    { name: "Pure White", hex: "#FFFFFF", token: "surface-elevated", use: "Cards, logo tiles" },
  ] },
  { group: "Derived (accessibility)", items: [
    { name: "Teal Ink", hex: "#266B65", token: "teal-ink / status-info", dark: true, use: "Teal text at body size", cr: "5.8:1" },
    { name: "Moss Ink", hex: "#4D683F", token: "moss-ink", dark: true, use: "Eyebrows, moss text", cr: "5.8:1" },
    { name: "Warning", hex: "#8A5A12", token: "status-warning", dark: true, use: "Warnings, demo labels", cr: "5.5:1" },
    { name: "Error", hex: "#9A3B2E", token: "status-error", dark: true, use: "Errors", cr: "6.5:1" },
  ] },
];

const TYPE = [
  ["hero", "text-hero", "Hero, Manrope, clamp 36→68"],
  ["display", "text-display", "Display, Manrope 650"],
  ["h1", "text-h1", "Page heading"],
  ["h2", "text-h2", "Section heading"],
  ["h3", "text-h3", "Card / sub-section heading"],
  ["body-lg", "text-body-lg", "Lead paragraph, 18/1.65"],
  ["body", "text-body", "Body text, Inter, 16/1.65"],
  ["small", "text-small", "Secondary text, 14/1.55"],
  ["caption", "text-caption", "Captions and metadata, 13"],
  ["meta", "text-meta uppercase font-semibold", "EYEBROW / META LABEL, 12"],
  ["editorial", "font-editorial text-body-lg", "Editorial, Source Serif 4, leads and quotes"],
] as const;

const MOTION_TOKENS = [
  ["--motion-fast", "180ms", "Hover, focus, underline"],
  ["--motion-base", "420ms", "Fades, page transition"],
  ["--motion-slow", "700ms", "Reveals, image masks"],
  ["--ease-out", "cubic-bezier(.2,.7,.2,1)", "Entrances"],
  ["--ease-emph", "cubic-bezier(.16,1,.3,1)", "Masks, emphasis"],
] as const;

export default function DesignSystem() {
  const { t, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const statuses: FeatureStatus[] = ["live", "preview", "inDevelopment", "planned", "unavailable"];
  return (
    <>
      <Seo title={t(UI.designSystem)} noindex />
      <PageHeader eyebrow={lang === "ar" ? "حين تلتقي الطبيعة بالذكاء" : "Nature Meets Intelligence"} title={t(UI.designSystem)}
        lead={ar ? "الرموز والخطوط والمكوّنات المشتركة بين جميع وحدات AGAC Intelligence. النسب الأساسية: نحو 65% أسطح فاتحة، ونحو 25% ألوان طبيعية داكنة، ونحو 10% ألوان إبراز." : fr ? "Les jetons, la typographie et les composants partagés par tous les modules d'AGAC Intelligence. Proportions de départ : ~65 % surfaces claires, ~25 % couleurs naturelles profondes, ~10 % accents." : "The tokens, typography and components shared by every AGAC Intelligence module. Starting proportions: ~65% light surfaces, ~25% deep natural colours, ~10% accents."} />

      <Section className="!pt-10">
        <h2 className="mb-6 text-h2">{ar ? "الألوان" : fr ? "Couleurs" : "Colour"}</h2>
        <div className="space-y-8">
          {SWATCHES.map((g) => (
            <div key={g.group}>
              <h3 className="mb-3 text-meta font-semibold uppercase text-ink-secondary">{g.group}</h3>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {g.items.map((s) => (
                  <li key={s.hex} className="overflow-hidden rounded-lg border hairline bg-surface-elevated">
                    <div className="flex h-20 items-end p-3" style={{ background: s.hex }}>
                      <span className="font-mono text-caption" style={{ color: s.dark ? "#FFFFFF" : "#17221C" }}>{s.hex}</span>
                    </div>
                    <div className="space-y-0.5 p-3">
                      <p className="text-small font-semibold">{s.name}</p>
                      <p className="font-mono text-caption text-ink-secondary">{s.token}</p>
                      <p className="text-caption text-ink-secondary">{s.use}</p>
                      {s.cr && <p className="text-caption font-medium text-ink">{s.cr}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <Notice tone="warning" className="mt-6" title={ar ? "التباين مُتحقَّق منه" : fr ? "Contraste vérifié" : "Contrast verified"}>
          {ar ? "لا يحقق Moss Green وWater Teal نسبة 4.5:1 على Ivory للنص العادي. استخدم Moss Ink / Teal Ink للنص، واحتفظ بالدرجات الأصلية للنصوص الكبيرة والتعبئة وعلامات البيانات." : fr ? "Moss Green et Water Teal échouent au seuil de 4,5:1 sur Ivory pour le texte courant. Utilisez Moss Ink / Teal Ink pour le texte, et réservez les teintes d'origine aux grands titres, aplats et marques de données." : "Moss Green and Water Teal fail 4.5:1 on Ivory for body text. Use Moss Ink / Teal Ink for text, and reserve the original hues for large type, fills and data marks."}
        </Notice>
      </Section>

      <Section tone="white" className="border-y hairline">
        <h2 className="mb-6 text-h2">{ar ? "الخطوط" : fr ? "Typographie" : "Typography"}</h2>
        <ul className="divide-y divide-line-subtle">
          {TYPE.map(([k, cls, sample]) => (
            <li key={k} className="grid items-baseline gap-2 py-4 md:grid-cols-[8rem_1fr]">
              <span className="font-mono text-caption text-ink-secondary">{k}</span>
              <span className={cls + (k === "display" || k === "hero" || k.startsWith("h") ? " font-display" : "")}>{sample}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section>
        <h2 className="mb-6 text-h2">{ar ? "المكوّنات" : fr ? "Composants" : "Components"}</h2>
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="space-y-4">
            <h3 className="text-h3">{ar ? "الأزرار" : fr ? "Boutons" : "Buttons"}</h3>
            <div className="flex flex-wrap gap-3"><Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="ghost">Ghost</Button><Button disabled>Disabled</Button></div>
            <div className="on-dark flex flex-wrap gap-3 rounded-lg bg-canopy p-4"><Button variant="inverse">Inverse</Button><Button variant="inverse-outline">Inverse outline</Button></div>
          </div>
          <div className="space-y-4">
            <h3 className="text-h3">{ar ? "حالة الميزات" : fr ? "Statuts de fonctionnalité" : "Feature status"}</h3>
            <div className="flex flex-wrap gap-2">{statuses.map((s) => <StatusPill key={s} status={s} />)}</div>
            <p className="text-caption text-ink-secondary">{ar ? "أيقونة + نص: لا تُنقل الحالة باللون وحده أبدًا." : fr ? "Icône + texte : le statut n'est jamais communiqué par la couleur seule." : "Icon + text: status is never conveyed by colour alone."}</p>
            <div className="flex flex-wrap gap-2"><Tag tone="water">Water</Tag><Tag tone="vegetation">Vegetation</Tag><Tag tone="climate">Climate</Tag><Tag>Neutral</Tag></div>
          </div>
          <div className="space-y-3">
            <h3 className="text-h3">Notices</h3>
            <Notice tone="info" title="Info">{ar ? "معلومة سياقية." : fr ? "Information contextuelle." : "Contextual information."}</Notice>
            <Notice tone="warning" title="Warning">{ar ? "البيانات غير متصلة." : fr ? "Donnée non connectée." : "Data not connected."}</Notice>
            <Notice tone="integrity" title="Integrity">{ar ? "ملاحظة شفافية." : fr ? "Note de transparence." : "Transparency note."}</Notice>
            <Notice tone="locked" title="Access">{ar ? "وصول محدود." : fr ? "Accès restreint." : "Access restricted."}</Notice>
          </div>
          <div className="space-y-3">
            <h3 className="text-h3">{ar ? "الحالات الفارغة" : fr ? "États vides" : "Empty states"}</h3>
            <EmptyState icon={Info} title={ar ? "لا شيء هنا بعد" : fr ? "Aucun élément" : "Nothing here yet"}>{ar ? "يشرح السبب وما يجب فعله بعد ذلك." : fr ? "Explique pourquoi et quoi faire ensuite." : "Explains why, and what to do next."}</EmptyState>
            <div role="status" className="space-y-2 rounded-lg border hairline p-4"><div className="h-4 w-1/2 animate-pulse rounded bg-sand" /><div className="h-3 w-3/4 animate-pulse rounded bg-sand/70" /><span className="sr-only">Loading</span></div>
          </div>
          <div className="space-y-3">
            <h3 className="text-h3">{ar ? "النماذج" : fr ? "Formulaires" : "Forms"}</h3>
            <label className="block text-small font-medium">Label<input className="mt-1.5 block w-full rounded-md border border-line-strong bg-surface-elevated px-3 py-2.5" placeholder="Placeholder" /></label>
            <label className="block text-small font-medium">{ar ? "حقل به خطأ" : fr ? "Champ en erreur" : "Field with error"}<input aria-invalid className="mt-1.5 block w-full rounded-md border border-status-error bg-surface-elevated px-3 py-2.5" defaultValue="x" /><span className="mt-1 block text-caption text-status-error">{ar ? "رسالة خطأ واضحة وقابلة للتنفيذ." : fr ? "Message d'erreur clair et actionnable." : "Clear, actionable error message."}</span></label>
          </div>
          <div className="space-y-3">
            <h3 className="text-h3">{ar ? "رموز الركائز" : fr ? "Glyphes de piliers" : "Pillar glyphs"}</h3>
            <div className="flex gap-4">{(["water", "vegetation", "canopy", "forest", "climate"] as const).map((tone, i) => <PillarGlyph key={tone} tone={tone} index={i + 1} />)}</div>
            <p className="text-caption text-ink-secondary">{ar ? "خطوط كنتورية طبوغرافية مولَّدة. زخرفية، مخفية عن قارئات الشاشة." : fr ? "Contours topographiques générés. Motif décoratif, masqué aux lecteurs d'écran." : "Generated topographic contours. Decorative, hidden from screen readers."}</p>
          </div>
        </div>
      </Section>
      <Section tone="white" className="border-t hairline">
        <h2 className="mb-2 text-h2">{ar ? "الحركة" : fr ? "Mouvement" : "Motion"}</h2>
        <p className="mb-8 max-w-prose font-editorial text-body-lg text-ink-secondary">{ar ? "الحركة توجّه القراءة ولا تؤخرها أبدًا. CSS وIntersectionObserver فقط، وتمرير أصلي. مع خيار «تقليل الحركة»، يُعرض كل شيء دفعة واحدة ويصبح النص المتتابع نصًا ثابتًا." : fr
          ? "Le mouvement guide la lecture ; il ne la retarde jamais. CSS et IntersectionObserver uniquement, défilement natif. Avec « réduire les animations », tout est affiché immédiatement et la machine à écrire devient un texte fixe."
          : "Motion guides reading; it never delays it. CSS and IntersectionObserver only, native scrolling. With “reduce motion”, everything is shown at once and the typewriter becomes static text."}</p>
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 text-h3">{ar ? "الرموز" : fr ? "Jetons" : "Tokens"}</h3>
            <table className="w-full text-small">
              <thead><tr className="text-start text-caption text-ink-secondary"><th scope="col" className="py-2 font-medium">Token</th><th scope="col" className="py-2 font-medium">{ar ? "القيمة" : fr ? "Valeur" : "Value"}</th><th scope="col" className="py-2 font-medium">{ar ? "الاستخدام" : fr ? "Usage" : "Use"}</th></tr></thead>
              <tbody className="divide-y divide-line-subtle">{MOTION_TOKENS.map(([k, v, u]) => <tr key={k}><td className="py-2 font-mono text-caption">{k}</td><td className="py-2 font-mono text-caption">{v}</td><td className="py-2">{u}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="space-y-3">
            <h3 className="text-h3">{ar ? "القواعد" : fr ? "Règles" : "Rules"}</h3>
            <ul className="list-disc space-y-1.5 ps-5 text-small">
              <li>{ar ? "حالات «قبل» لا توجد إلا مع prefers-reduced-motion: no-preference." : fr ? "Les états « avant » n'existent que sous prefers-reduced-motion: no-preference." : "“Before” states exist only under prefers-reduced-motion: no-preference."}</li>
              <li>{ar ? "كل ما يتحرك أكثر من 5 ثوانٍ له زر إيقاف مؤقت (WCAG 2.2.2)." : fr ? "Toute animation de plus de 5 s a un bouton pause (WCAG 2.2.2)." : "Anything that moves for more than 5 s has a pause button (WCAG 2.2.2)."}</li>
              <li>{ar ? "العدّادات: أرقام حقيقية وموثَّقة المصدر فقط؛ تبقى القيمة النهائية في DOM." : fr ? "Compteurs : uniquement sur des chiffres réels et sourcés ; la valeur finale reste dans le DOM." : "Counters: real, sourced figures only; the final value stays in the DOM."}</li>
              <li>{ar ? "لا تأثير اختلاف المنظر على النص؛ معامل ≤ 0.12 على الزخارف." : fr ? "Pas de parallaxe sur le texte ; facteur ≤ 0,12 sur les motifs décoratifs." : "No parallax on text; factor ≤ 0.12 on decorative motifs."}</li>
              <li>{ar ? "لا مكتبة للاستيلاء على التمرير: يبقى التمرير أصليًا." : fr ? "Aucune bibliothèque de défilement : le défilement reste natif." : "No scroll-hijacking library: scrolling stays native."}</li>
            </ul>
          </div>
          <div className="space-y-3">
            <h3 className="text-h3">Typewriter</h3>
            <div className="on-dark rounded-lg bg-canopy p-5"><Typewriter phrases={["Learn. Understand. Transform.", "Knowledge into Climate Action."]} className="font-display text-h3 font-semibold text-lime" labels={{ pause: ar ? "إيقاف المثال مؤقتًا" : fr ? "Mettre en pause l'exemple" : "Pause the example" }} /></div>
          </div>
          <div className="space-y-3">
            <h3 className="text-h3">SplitWords · Counter</h3>
            <p className="font-display text-h2"><SplitWords text={ar ? "كلمات تظهر واحدة تلو الأخرى" : fr ? "Mots révélés un à un" : "Words revealed one by one"} /></p>
            <p className="font-display text-[2.5rem] font-semibold leading-none text-canopy"><Counter value={16} locale={lang} /></p>
            <p className="text-caption text-ink-secondary">{ar ? "16 = الوحدات الموضوعية المنجزة في 2025 (رقم حقيقي)." : fr ? "16 = modules thématiques dispensés en 2025 (chiffre réel)." : "16 = thematic modules delivered in 2025 (real figure)."}</p>
          </div>
          <div className="space-y-3">
            <h3 className="text-h3">Reveal · Stagger</h3>
            <Reveal variant="mask" className="rounded-lg bg-sand p-6 text-small">variant="mask"</Reveal>
            <Stagger as="ul" className="grid grid-cols-3 gap-2 text-caption">
              {["up", "70ms", "140ms"].map((x) => <li key={x} className="rounded-md border hairline p-3">{x}</li>)}
            </Stagger>
          </div>
        </div>
      </Section>
    </>
  );
}
