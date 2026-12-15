import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { Button, Notice, PageHeader, Section } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { SITE } from "@/config/site";
import { cn } from "@/lib/cn";

type Errors = Partial<Record<"name" | "email" | "topic" | "message" | "consent", string>>;
const TOPICS = [
  { v: "partnership", fr: "Partenariat institutionnel", en: "Institutional partnership" },
  { v: "data", fr: "Données et recherche", en: "Data and research" },
  { v: "learning", fr: "Formation / édition 2026", en: "Learning / 2026 edition" },
  { v: "media", fr: "Presse et médias", en: "Press and media" },
  { v: "other", fr: "Autre", en: "Other" },
];

/**
 * Working form without a backend: validates input, then opens the visitor's email client
 * with a pre-filled message. Phase 2 replaces this with a Supabase Edge Function.
 */
export default function Contact() {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const err: Errors = {};
    if (v("name").length < 2) err.name = fr ? "Indiquez votre nom." : "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) err.email = fr ? "Indiquez une adresse e-mail valide, par ex. nom@exemple.org." : "Enter a valid email address, e.g. name@example.org.";
    if (!v("topic")) err.topic = fr ? "Choisissez un sujet." : "Choose a topic.";
    if (v("message").length < 20) err.message = fr ? "Votre message doit contenir au moins 20 caractères." : "Your message must be at least 20 characters.";
    if (!f.get("consent")) err.consent = fr ? "Votre accord est nécessaire pour que nous puissions vous répondre." : "Your consent is needed for us to reply.";
    setErrors(err);
    if (Object.keys(err).length) {
      (e.currentTarget.querySelector(`[name="${Object.keys(err)[0]}"]`) as HTMLElement | null)?.focus();
      return;
    }
    const topic = TOPICS.find((t) => t.v === v("topic"))!;
    const subject = `[AGAC Intelligence] ${fr ? topic.fr : topic.en}, ${v("name")}`;
    const body = `${v("message")}\n\n${v("name")}${v("org") ? `, ${v("org")}` : ""}\n${v("email")}`;
    window.location.href = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setDone(true);
  }

  const field = "mt-1.5 block w-full rounded-md border bg-surface-elevated px-3 py-2.5 text-body placeholder:text-ink-secondary/70";
  const fieldCls = (k: keyof Errors) => cn(field, errors[k] ? "border-status-error" : "border-line-strong");
  const Err = ({ k }: { k: keyof Errors }) => errors[k] ? <p id={`${k}-err`} className="mt-1 text-caption font-medium text-status-error">{errors[k]}</p> : null;
  const aria = (k: keyof Errors) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-err` : undefined });

  return (
    <>
      <Seo title="Contact" />
      <PageHeader eyebrow="AGAC" title={fr ? "Nous contacter" : "Contact us"} lead={fr ? "Partenariats, recherche, formation ou presse : écrivez-nous." : "Partnerships, research, learning or press: write to us."} />
      <Section className="!pt-10">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <form noValidate onSubmit={submit} className="space-y-5" aria-describedby="form-help">
            <p id="form-help" className="text-small text-ink-secondary">{fr ? "Tous les champs sont obligatoires sauf mention contraire." : "All fields are required unless marked optional."}</p>
            {Object.keys(errors).length > 0 && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{fr ? "Veuillez corriger les champs signalés." : "Please correct the highlighted fields."}</div>}
            {done && <div role="status"><Notice tone="info" title={fr ? "Votre logiciel de messagerie s'est ouvert" : "Your email app has opened"}>{fr ? `Envoyez le message pré-rempli depuis votre messagerie. Si rien ne s'est ouvert, écrivez directement à ${SITE.contactEmail}.` : `Send the pre-filled message from your email app. If nothing opened, write directly to ${SITE.contactEmail}.`}</Notice></div>}
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-small font-medium">{fr ? "Nom complet" : "Full name"}<input name="name" autoComplete="name" className={fieldCls("name")} {...aria("name")} /><Err k="name" /></label>
              <label className="block text-small font-medium">{fr ? "Adresse e-mail" : "Email address"}<input name="email" type="email" autoComplete="email" className={fieldCls("email")} {...aria("email")} /><Err k="email" /></label>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-small font-medium">{fr ? "Organisation (facultatif)" : "Organisation (optional)"}<input name="org" autoComplete="organization" className={field + " border-line-strong"} /></label>
              <label className="block text-small font-medium">{fr ? "Sujet" : "Topic"}
                <select name="topic" defaultValue="" className={fieldCls("topic")} {...aria("topic")}>
                  <option value="" disabled>{fr ? "Choisir…" : "Choose…"}</option>
                  {TOPICS.map((t) => <option key={t.v} value={t.v}>{fr ? t.fr : t.en}</option>)}
                </select><Err k="topic" />
              </label>
            </div>
            <label className="block text-small font-medium">{fr ? "Message" : "Message"}<textarea name="message" rows={6} className={fieldCls("message")} {...aria("message")} /><Err k="message" /></label>
            <div>
              <label className="flex items-start gap-3 text-small">
                <input name="consent" type="checkbox" className="size-6 shrink-0 accent-canopy" {...aria("consent")} />
                <span>{fr ? "J'accepte que l'AGAC utilise ces informations uniquement pour répondre à ma demande." : "I agree that AGAC may use this information solely to reply to my request."}</span>
              </label>
              <Err k="consent" />
            </div>
            <Button type="submit" size="lg"><Mail aria-hidden className="size-4" />{fr ? "Préparer le message" : "Prepare message"}</Button>
          </form>
          <aside className="space-y-4">
            <div className="rounded-lg bg-canopy p-6 text-ivory on-dark">
              <p className="eyebrow">E-mail</p>
              <a href={`mailto:${SITE.contactEmail}`} className="link mt-2 inline-block break-all text-body-lg">{SITE.contactEmail}</a>
            </div>
            <Notice tone="info">{fr ? "Le formulaire ouvre votre messagerie avec un message pré-rempli. L'envoi direct depuis le site arrivera avec le back-office (Phase 2)." : "The form opens your email app with a pre-filled message. Direct sending from the site arrives with the back-office (Phase 2)."}</Notice>
          </aside>
        </div>
      </Section>
    </>
  );
}
