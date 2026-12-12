import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, Gauge, LogOut, Shield, Users } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { useAuth, type Profile } from "@/lib/auth";
import { RequireAuth, ROLE_LABEL } from "@/components/auth";
import { Button, EmptyState, Notice, Section, Tag } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { PILLARS } from "@/content/pillars";
import { StatusPill } from "@/components/ui";

export default function Workspace() {
  return <RequireAuth><WorkspaceInner /></RequireAuth>;
}

function WorkspaceInner() {
  const { t, to, lang } = useLocale();
  const fr = lang === "fr";
  const auth = useAuth();
  if (!auth.available) {
    return <Section><EmptyState titleAs="h1" className="mx-auto max-w-lg" title={fr ? "Espace indisponible" : "Workspace unavailable"}>{fr ? "Les comptes ne sont pas encore ouverts." : "Accounts are not open yet."}</EmptyState></Section>;
  }
  const p = auth.profile;
  const shortcuts = [
    { href: to("intelligence"), icon: Gauge, label: fr ? "Catalogue d'indicateurs" : "Indicator catalogue", show: true },
    { href: to("archive"), icon: Building2, label: "AGAC 2025", show: true },
    { href: to("admin"), icon: Shield, label: fr ? "Gestion des partenaires" : "Partner management", show: auth.isStaff },
    { href: to("adminUsers"), icon: Users, label: fr ? "Utilisateurs et rôles" : "Users and roles", show: auth.isAdmin },
  ].filter((s) => s.show);

  return (
    <>
      <Seo title={fr ? "Mon espace" : "My workspace"} />
      <Section className="!pt-10">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <p className="eyebrow">{fr ? "Mon espace" : "My workspace"}</p>
            <h1 className="text-h1">{fr ? "Bonjour" : "Hello"}, {p?.display_name ?? auth.email}</h1>
            <div className="flex flex-wrap gap-2">{auth.roles.map((r) => <Tag key={r}>{ROLE_LABEL[r]?.[lang] ?? r}</Tag>)}</div>
          </div>
          <Button variant="secondary" onClick={() => auth.signOut()}><LogOut aria-hidden className="size-4" />{fr ? "Se déconnecter" : "Sign out"}</Button>
        </div>

        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div className="space-y-8">
            <div>
              <h2 className="mb-4 text-h3">{fr ? "Raccourcis" : "Shortcuts"}</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {shortcuts.map((s) => (
                  <li key={s.href}><Link to={s.href} className="group flex items-center gap-3 rounded-lg border hairline bg-surface-elevated p-4 hover:shadow-lg">
                    <s.icon aria-hidden className="size-5 text-moss-ink" /><span className="flex-1 text-small font-medium">{s.label}</span><ArrowRight aria-hidden className="size-4 text-ink-secondary group-hover:text-canopy" />
                  </Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="mb-4 text-h3">{fr ? "Mes modules" : "My modules"}</h2>
              <ul className="divide-y divide-line-subtle rounded-lg border hairline bg-surface-elevated">
                {PILLARS.map((pl) => (
                  <li key={pl.id} className="flex items-center justify-between gap-3 p-4 text-small">
                    <Link to={to(pl.route)} className="font-medium hover:text-canopy">{t(pl.name)}</Link><StatusPill status={pl.status} />
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-caption text-ink-secondary">{fr ? "Progression, ressources enregistrées et recommandations apparaîtront ici à l'ouverture des modules." : "Progress, saved resources and recommendations will appear here as modules open."}</p>
            </div>
          </div>
          {p ? <ProfileForm profile={p} /> : <Notice tone="warning">{fr ? "Profil introuvable. Rechargez la page ; si le problème persiste, contactez l'équipe." : "Profile not found. Reload the page; if this persists, contact the team."}</Notice>}
        </div>
      </Section>
    </>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const auth = useAuth();
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("display_name") ?? "").trim();
    const country = String(f.get("country_code") ?? "").trim().toUpperCase();
    if (name.length < 1 || name.length > 120) { setError(fr ? "Le nom doit contenir entre 1 et 120 caractères." : "Name must be 1–120 characters."); setState("error"); return; }
    if (country && !/^[A-Z]{2}$/.test(country)) { setError(fr ? "Code pays : deux lettres (ex. TD)." : "Country code: two letters (e.g. TD)."); setState("error"); return; }
    setState("saving"); setError(null);
    const r = await auth.updateProfile({
      display_name: name, preferred_locale: f.get("preferred_locale") === "en" ? "en" : "fr", country_code: country || null,
      bio: String(f.get("bio") ?? "").trim() || null, visibility: (f.get("visibility") as Profile["visibility"]) ?? "private",
      consent_directory: !!f.get("consent_directory"), consent_messaging: !!f.get("consent_messaging"),
    });
    if (r.error) { setError(r.error); setState("error"); } else setState("saved");
  }
  const input = "mt-1.5 block w-full rounded-md border border-line-strong bg-surface-elevated px-3 py-2.5 text-body";
  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-lg border hairline bg-surface-elevated p-6">
      <h2 className="text-h3">{fr ? "Profil et confidentialité" : "Profile and privacy"}</h2>
      <div role="status" aria-live="polite">
        {state === "saved" && <Notice tone="integrity">{fr ? "Profil enregistré." : "Profile saved."}</Notice>}
        {state === "error" && error && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{error}</div>}
      </div>
      <label className="block text-small font-medium">{fr ? "Nom affiché" : "Display name"}<input name="display_name" defaultValue={profile.display_name} maxLength={120} className={input} /></label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-small font-medium">{fr ? "Langue préférée" : "Preferred language"}
          <select name="preferred_locale" defaultValue={profile.preferred_locale} className={input}><option value="fr">Français</option><option value="en">English</option></select></label>
        <label className="block text-small font-medium">{fr ? "Pays (code ISO, facultatif)" : "Country (ISO code, optional)"}<input name="country_code" defaultValue={profile.country_code ?? ""} maxLength={2} placeholder="TD" className={input + " uppercase"} /></label>
      </div>
      <label className="block text-small font-medium">{fr ? "Présentation (facultatif)" : "About you (optional)"}<textarea name="bio" rows={3} maxLength={1000} defaultValue={profile.bio ?? ""} className={input} /></label>
      <fieldset className="space-y-3">
        <legend className="text-small font-medium">{fr ? "Visibilité du profil" : "Profile visibility"}</legend>
        {(["private", "members", "public"] as const).map((v) => (
          <label key={v} className="flex items-start gap-3 text-small">
            <input type="radio" name="visibility" value={v} defaultChecked={profile.visibility === v} className="mt-1 accent-canopy" />
            <span>{{ private: fr ? "Privé — visible par vous seul·e" : "Private — visible only to you", members: fr ? "Membres — visible par les membres connectés" : "Members — visible to signed-in members", public: fr ? "Public — visible par tous (annuaire public, à venir)" : "Public — visible to everyone (public directory, upcoming)" }[v]}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="text-small font-medium">{fr ? "Consentements" : "Consent"}</legend>
        <label className="flex items-start gap-3 text-small"><input type="checkbox" name="consent_directory" defaultChecked={profile.consent_directory} className="mt-1 accent-canopy" /><span>{fr ? "Apparaître dans l'annuaire des membres d'AGAC Connect." : "Appear in the AGAC Connect member directory."}</span></label>
        <label className="flex items-start gap-3 text-small"><input type="checkbox" name="consent_messaging" defaultChecked={profile.consent_messaging} className="mt-1 accent-canopy" /><span>{fr ? "Recevoir des messages d'autres membres (lorsque la messagerie ouvrira)." : "Receive messages from other members (when messaging opens)."}</span></label>
        <p className="text-caption text-ink-secondary">{fr ? "Votre profil n'apparaît dans l'annuaire que si vous cochez la première case ET choisissez « Membres » ou « Public »." : "Your profile appears in the directory only if you tick the first box AND choose “Members” or “Public”."}</p>
      </fieldset>
      <Button type="submit" disabled={state === "saving"} aria-busy={state === "saving"}>{state === "saving" ? (fr ? "Enregistrement…" : "Saving…") : (fr ? "Enregistrer" : "Save")}</Button>
    </form>
  );
}
