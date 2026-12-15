import { useEffect, useMemo, useRef, useState } from "react";
import { Archive, Eye, Pencil, Plus, RotateCcw, Send, ShieldAlert, Upload, X } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { CATEGORY_LABEL, STATUS_LABEL, type Partner, type PartnerCategory, type PartnerStatus } from "@/content/partners.seed";
import { Button, Notice, Section, btn } from "@/components/ui";
import { PartnerLogo } from "@/components/partners";
import { Seo } from "@/components/layout/Seo";
import { backend, partnerStore, publishBlockers, usePartners } from "@/lib/partnerStore";
import type { AuditEntry } from "@/lib/partnerBackends";
import { useAuth } from "@/lib/auth";
import { RequireAuth } from "@/components/auth";
import { PageLoading } from "./PageLoading";
import { cn } from "@/lib/cn";

const STATUS_STYLE: Record<PartnerStatus, string> = {
  draft: "border-line-strong/60 text-ink-secondary border-dashed",
  pending_validation: "border-status-warning/40 text-status-warning bg-status-warning/[0.06]",
  published: "border-forest/40 text-forest bg-forest/[0.06]",
  archived: "border-line-strong/40 text-ink-secondary bg-graphite/[0.04]",
};

const blank = (): Partner => ({
  id: "p-" + Math.random().toString(36).slice(2, 9), slug: "", name: { fr: "", en: "" }, logo: "", logoUsage: "to_confirm",
  websiteVerified: false, description: null, descriptionValidated: false, status: "draft",
  editions: [{ edition: "2025", categories: [], contribution: null, contributionDocumented: false, displayOrder: 99 }],
  updatedAt: new Date().toISOString().slice(0, 10),
});

export default function AdminPartners() {
  return <RequireAuth need="staff"><AdminPartnersInner /></RequireAuth>;
}

function AdminPartnersInner() {
  const { t, lang } = useLocale();
  const fr = lang === "fr";
  const auth = useAuth();
  const store = usePartners("all");
  const partners = store.list;
  const remote = backend.kind === "supabase";
  // Server mode: only admins publish (the database enforces this too).
  const canPublish = !remote || auth.isAdmin;
  const [filter, setFilter] = useState<PartnerStatus | "all">("all");
  const [editing, setEditing] = useState<Partner | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const counts = useMemo(() => partners.reduce((a, p) => ({ ...a, [p.status]: (a[p.status] ?? 0) + 1 }), {} as Record<string, number>), [partners]);
  const rows = partners.filter((p) => filter === "all" || p.status === filter).sort((a, b) => (a.editions[0]?.displayOrder ?? 99) - (b.editions[0]?.displayOrder ?? 99));

  const say = (m: string) => { setFlash(m); setTimeout(() => setFlash(null), 6000); };
  const setStatus = async (p: Partner, s: PartnerStatus) => {
    try {
      await partnerStore.setStatus(p.id, s);
      say(`${t(p.name)} → ${t(STATUS_LABEL[s])}`);
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      say(m === "blocked" ? (fr ? "Publication bloquée : complétez ou documentez la fiche." : "Publishing blocked: complete or document the record.")
        : (fr ? "Refusé par le serveur : " : "Refused by the server: ") + m);
    }
  };
  if (store.status === "loading" && !partners.length) return <PageLoading />;

  return (
    <>
      <Seo title={fr ? "Administration des partenaires" : "Partner administration"} noindex />
      <Section className="!pt-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow">CMS</p><h1 className="text-h1">{fr ? "Gestion des partenaires" : "Partner management"}</h1></div>
          <div className="flex gap-2">
            {partnerStore.reset && <Button variant="secondary" onClick={async () => { if (confirm(fr ? "Réinitialiser toutes les fiches aux données d'origine ?" : "Reset all records to the original seed?")) { await partnerStore.reset!(); say(fr ? "Données réinitialisées." : "Data reset."); } }}><RotateCcw aria-hidden className="size-4" />{fr ? "Réinitialiser" : "Reset"}</Button>}
            <Button onClick={() => setEditing(blank())}><Plus aria-hidden className="size-4" />{fr ? "Ajouter un partenaire" : "Add partner"}</Button>
          </div>
        </div>

        {remote ? (
          <Notice tone="integrity" className="mb-6" title={fr ? "Connecté au serveur" : "Connected to the server"}>
            {fr
              ? `Chaque action est vérifiée par la base de données (Row Level Security). ${auth.isAdmin ? "En tant qu'administrateur·rice, vous pouvez valider et publier." : "En tant qu'éditeur·rice, vous préparez et soumettez ; la publication est réservée aux administrateurs. Toute modification d'une fiche publiée la renvoie en validation."}`
              : `Every action is checked by the database (Row Level Security). ${auth.isAdmin ? "As an administrator, you can validate and publish." : "As an editor, you prepare and submit; publishing is reserved for administrators. Editing a published record sends it back to validation."}`}
          </Notice>
        ) : (
        <Notice tone="locked" className="mb-6" title={fr ? "Prototype local, non sécurisé" : "Local prototype, not secured"}>
          {fr
            ? "Les modifications sont enregistrées uniquement dans ce navigateur (localStorage) et n'affectent aucun autre visiteur. En production, cet écran sera réservé aux administrateurs authentifiés et chaque écriture sera contrôlée côté serveur par les politiques RLS de Supabase (voir supabase/migrations)."
            : "Changes are stored only in this browser (localStorage) and affect no other visitor. In production this screen is restricted to authenticated administrators and every write is enforced server-side by Supabase RLS policies (see supabase/migrations)."}
        </Notice>
        )}
        {store.status === "error" && <div role="alert" className="mb-4 rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{fr ? "Chargement impossible : " : "Could not load: "}{store.error} <button type="button" className="link ml-2" onClick={() => partnerStore.reload("all")}>{fr ? "Réessayer" : "Retry"}</button></div>}

        <div role="status" aria-live="polite" className="min-h-[1.5rem] text-small font-medium text-forest">{flash}</div>

        <div className="mb-4 flex flex-wrap gap-2">
          {(["all", "draft", "pending_validation", "published", "archived"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}
              className={cn("rounded-full border px-3 py-1 text-caption font-medium", filter === s ? "border-canopy bg-canopy text-ivory" : "border-line-strong/60 bg-surface-elevated")}>
              {s === "all" ? (fr ? "Toutes" : "All") : t(STATUS_LABEL[s])} <span className="tabular opacity-70">({s === "all" ? partners.length : counts[s] ?? 0})</span>
            </button>
          ))}
        </div>

        <div className="relative overflow-x-auto rounded-lg border hairline bg-surface-elevated">
          <table className="w-full min-w-[760px] text-left text-small">
            <thead className="border-b hairline bg-ivory text-caption uppercase tracking-wide text-ink-secondary">
              <tr><th className="p-3 font-semibold">Logo</th><th className="p-3 font-semibold">{fr ? "Organisation" : "Organisation"}</th><th className="p-3 font-semibold">{fr ? "Statut" : "Status"}</th><th className="p-3 font-semibold">{fr ? "Contrôles" : "Checks"}</th><th className="p-3 text-right font-semibold">Actions</th></tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const blockers = publishBlockers(p);
                const doc = p.editions[0]?.contributionDocumented;
                return (
                  <tr key={p.id} className="border-b hairline last:border-0 align-top">
                    <td className="p-3"><div className="w-24"><PartnerLogo partner={p} size="sm" className="!h-14 border hairline !p-2" /></div></td>
                    <td className="p-3">
                      <p className="font-medium">{t(p.name) || <em className="text-ink-secondary">{fr ? "(sans nom)" : "(unnamed)"}</em>}</p>
                      <p className="font-mono text-caption text-ink-secondary">/{p.slug || (fr ? "adresse à définir" : "address to set")} · {p.editions.map((e) => e.edition).join(", ")}</p>
                      {p.adminNote && <p className="mt-1 flex max-w-md gap-1 text-caption text-status-warning"><ShieldAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />{p.adminNote}</p>}
                    </td>
                    <td className="p-3"><span className={cn("inline-block rounded-full border px-2 py-0.5 text-caption font-medium", STATUS_STYLE[p.status])}>{t(STATUS_LABEL[p.status])}</span></td>
                    <td className="p-3 text-caption text-ink-secondary">
                      <ul className="space-y-0.5">
                        <li>{doc ? "✓" : "○"} {fr ? "Contribution documentée" : "Contribution documented"}</li>
                        <li>{p.editions[0]?.evidence ? "✓" : "○"} {fr ? "Pièce justificative" : "Evidence on file"}</li>
                        <li>{p.logoUsage === "authorised" ? "✓" : "○"} {fr ? "Usage du logo autorisé" : "Logo use authorised"}</li>
                        <li>{p.websiteVerified ? "✓" : "○"} {fr ? "Site vérifié" : "Website verified"}</li>
                        {blockers.length > 0 && <li className="font-medium text-status-error">✕ {fr ? "Non publiable" : "Not publishable"}</li>}
                      </ul>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button type="button" className={btn("ghost", "sm")} onClick={() => setEditing(structuredClone(p))}><Pencil aria-hidden className="size-3.5" />{fr ? "Modifier" : "Edit"}</button>
                        {p.status === "draft" && <button type="button" className={btn("secondary", "sm")} onClick={() => setStatus(p, "pending_validation")}><Send aria-hidden className="size-3.5" />{fr ? "Soumettre" : "Submit"}</button>}
                        {p.status === "pending_validation" && canPublish && <button type="button" disabled={blockers.length > 0} title={blockers.length ? (fr ? "Fiche incomplète ou non documentée" : "Incomplete or undocumented record") : undefined} className={btn("primary", "sm")} onClick={() => setStatus(p, "published")}><Eye aria-hidden className="size-3.5" />{fr ? "Valider & publier" : "Validate & publish"}</button>}
                        {p.status === "published" && <button type="button" className={btn("secondary", "sm")} onClick={() => setStatus(p, "pending_validation")}>{fr ? "Dépublier" : "Unpublish"}</button>}
                        {p.status !== "archived" && <button type="button" className={btn("ghost", "sm")} onClick={() => setStatus(p, "archived")}><Archive aria-hidden className="size-3.5" />{fr ? "Archiver" : "Archive"}</button>}
                        {p.status === "archived" && <button type="button" className={btn("ghost", "sm")} onClick={() => setStatus(p, "draft")}>{fr ? "Restaurer" : "Restore"}</button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <AuditLog />
      </Section>
      {editing && <Editor key={editing.id} initial={editing} onClose={() => setEditing(null)} onSaved={(n) => { setEditing(null); say((fr ? "Enregistré : " : "Saved: ") + n); }} />}
    </>
  );
}

function AuditLog() {
  const { lang } = useLocale();
  const store = usePartners("all");
  const [log, setLog] = useState<AuditEntry[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { partnerStore.auditLog().then((l) => setLog(l.slice(0, 12)), (e) => setErr(String(e?.message ?? e))); }, [store.list]);
  return (
    <details className="mt-8 rounded-lg border hairline bg-surface-elevated p-4 text-small">
      <summary className="cursor-pointer font-medium">{lang === "fr" ? "Journal d'audit" : "Audit log"} <span className="text-ink-secondary">({log?.length ?? "…"})</span></summary>
      {err && <p role="alert" className="mt-2 text-status-error">{err}</p>}
      {log && log.length === 0 && <p className="mt-2 text-ink-secondary">{lang === "fr" ? "Aucune action enregistrée (ou accès réservé aux administrateurs)." : "No actions recorded (or access restricted to administrators)."}</p>}
      {log && log.length > 0 && <ul className="mt-3 space-y-1 font-mono text-caption text-ink-secondary">{log.map((l, i) => <li key={i}>{l.at.replace("T", " ").slice(0, 19)} · {l.partnerId} · {l.action}{l.detail ? ` → ${l.detail}` : ""}{l.actor ? ` · ${l.actor.slice(0, 8)}` : ""}</li>)}</ul>}
    </details>
  );
}

function Editor({ initial, onClose, onSaved }: { initial: Partner; onClose: () => void; onSaved: (name: string) => void }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const [p, setP] = useState<Partner>(initial);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const link = p.editions[0];
  const setLink = (patch: Partial<typeof link>) => setP({ ...p, editions: [{ ...link, ...patch }, ...p.editions.slice(1)] });
  const input = "mt-1 block w-full rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-small";

  function onFile(f?: File) {
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return setErr(fr ? "Format accepté : PNG, JPEG ou WebP." : "Accepted formats: PNG, JPEG or WebP.");
    if (f.size > 300_000) return setErr(fr ? "Fichier trop lourd (300 Ko max. en mode prototype)." : "File too large (300 KB max in prototype mode).");
    setLogoFile(f); setP({ ...p, logo: URL.createObjectURL(f) }); setErr(null);
  }
  async function save() {
    if (!p.name.fr.trim() || !p.name.en.trim()) return setErr(fr ? "Le nom est requis en français et en anglais." : "Name is required in French and English.");
    const slug = (p.slug || p.name.fr).normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (partnerStore.get().list.some((x) => x.slug === slug && x.id !== p.id)) return setErr(fr ? "Cet identifiant d'URL est déjà utilisé." : "This URL slug is already in use.");
    if (link.contributionDocumented && !link.evidence?.trim()) return setErr(fr ? "Indiquez la référence de la pièce justificative avant de cocher « documentée »." : "Enter the supporting document reference before ticking “documented”.");
    const next = { ...p, slug, logo: logoFile ? initial.logo : p.logo };
    // Local mode mirrors the server: a published record that no longer meets the rules goes back to validation.
    if (next.status === "published" && publishBlockers(next).length) next.status = "pending_validation";
    setBusy(true); setErr(null);
    try { await partnerStore.save(next, logoFile); onSaved(next.name[lang]); }
    catch (e) { setErr((fr ? "Refusé par le serveur : " : "Refused by the server: ") + (e instanceof Error ? e.message : String(e))); }
    finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-labelledby="editor-title">
      <div className="absolute inset-0 bg-graphite/40" onClick={onClose} />
      <div className="absolute inset-y-0 right-0 flex w-[min(40rem,100%)] flex-col bg-surface shadow-lg">
        <div className="flex items-center justify-between border-b hairline px-6 py-4">
          <h2 id="editor-title" className="text-h3">{initial.name.fr ? (fr ? "Modifier la fiche" : "Edit record") : (fr ? "Nouveau partenaire" : "New partner")}</h2>
          <button type="button" className={btn("ghost", "sm")} onClick={onClose}><X aria-hidden className="size-4" /><span className="sr-only">{fr ? "Fermer" : "Close"}</span></button>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {err && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{err}</div>}
          <fieldset className="space-y-3">
            <legend className="mb-1 text-meta font-semibold uppercase text-ink-secondary">{fr ? "Identité" : "Identity"}</legend>
            <label className="block text-small font-medium">{fr ? "Nom (FR)" : "Name (FR)"}<input autoFocus className={input} value={p.name.fr} onChange={(e) => setP({ ...p, name: { ...p.name, fr: e.target.value } })} /></label>
            <label className="block text-small font-medium">{fr ? "Nom (EN)" : "Name (EN)"}<input className={input} value={p.name.en} onChange={(e) => setP({ ...p, name: { ...p.name, en: e.target.value } })} /></label>
            <label className="block text-small font-medium">{fr ? "Identifiant d'URL" : "URL slug"}<input className={input + " font-mono"} value={p.slug} placeholder={fr ? "généré automatiquement" : "auto-generated"} onChange={(e) => setP({ ...p, slug: e.target.value })} /></label>
            <div className="flex items-center gap-4">
              <div className="w-32">{p.logo ? <PartnerLogo partner={p} size="sm" className="border hairline" /> : <div className="grid h-20 place-items-center rounded-md border border-dashed border-line-strong text-caption text-ink-secondary">{fr ? "Aucun logo" : "No logo"}</div>}</div>
              <div className="space-y-2">
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
                <button type="button" className={btn("secondary", "sm")} onClick={() => fileRef.current?.click()}><Upload aria-hidden className="size-3.5" />{fr ? "Téléverser le logo officiel" : "Upload official logo"}</button>
                <label className="flex items-center gap-2 text-caption"><input type="checkbox" className="accent-canopy" checked={p.logoUsage === "authorised"} onChange={(e) => setP({ ...p, logoUsage: e.target.checked ? "authorised" : "to_confirm" })} />{fr ? "Autorisation d'usage du logo obtenue" : "Logo usage permission obtained"}</label>
              </div>
            </div>
            <label className="block text-small font-medium">{fr ? "Site officiel" : "Official website"}<input type="url" className={input} value={p.website ?? ""} placeholder="https://" onChange={(e) => setP({ ...p, website: e.target.value || undefined })} /></label>
            <label className="flex items-center gap-2 text-caption"><input type="checkbox" className="accent-canopy" checked={p.websiteVerified} onChange={(e) => setP({ ...p, websiteVerified: e.target.checked })} />{fr ? "Lien vérifié" : "Link verified"}</label>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-1 text-meta font-semibold uppercase text-ink-secondary">{fr ? "Description de l'organisation" : "Organisation description"}</legend>
            <textarea rows={2} className={input} placeholder="FR" value={p.description?.fr ?? ""} onChange={(e) => setP({ ...p, description: { fr: e.target.value, en: p.description?.en ?? "" } })} />
            <textarea rows={2} className={input} placeholder="EN" value={p.description?.en ?? ""} onChange={(e) => setP({ ...p, description: { en: e.target.value, fr: p.description?.fr ?? "" } })} />
            <label className="flex items-center gap-2 text-caption"><input type="checkbox" className="accent-canopy" checked={p.descriptionValidated} onChange={(e) => setP({ ...p, descriptionValidated: e.target.checked })} />{fr ? "Description validée (affichée publiquement)" : "Description validated (shown publicly)"}</label>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-1 text-meta font-semibold uppercase text-ink-secondary">{fr ? `Relation, édition ${link.edition}` : `Relationship, ${link.edition} edition`}</legend>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(CATEGORY_LABEL) as PartnerCategory[]).map((c) => (
                <label key={c} className="flex items-center gap-2 text-small">
                  <input type="checkbox" className="accent-canopy" checked={link.categories.includes(c)}
                    onChange={(e) => setLink({ categories: e.target.checked ? [...link.categories, c] : link.categories.filter((x) => x !== c) })} />
                  {CATEGORY_LABEL[c][lang]}
                </label>
              ))}
            </div>
            <textarea rows={2} className={input} placeholder={fr ? "Contribution documentée (FR)" : "Documented contribution (FR)"} value={link.contribution?.fr ?? ""} onChange={(e) => setLink({ contribution: { fr: e.target.value, en: link.contribution?.en ?? "" } })} />
            <textarea rows={2} className={input} placeholder={fr ? "Contribution documentée (EN)" : "Documented contribution (EN)"} value={link.contribution?.en ?? ""} onChange={(e) => setLink({ contribution: { en: e.target.value, fr: link.contribution?.fr ?? "" } })} />
            <label className="block text-small font-medium">{fr ? "Référence de la pièce justificative (interne)" : "Supporting document reference (internal)"}
              <input className={input} value={link.evidence ?? ""} placeholder={fr ? "ex. Convention AGAC-2025-014, courrier du 12/03/2025" : "e.g. Agreement AGAC-2025-014, letter of 12/03/2025"} onChange={(e) => setLink({ evidence: e.target.value })} />
            </label>
            <label className="flex items-start gap-2 text-small"><input type="checkbox" className="mt-1 accent-canopy" checked={link.contributionDocumented} onChange={(e) => setLink({ contributionDocumented: e.target.checked })} />
              <span>{fr ? "Une pièce justificative (convention, courrier, rapport) est archivée pour cette catégorie et cette contribution." : "A supporting document (agreement, letter, report) is on file for this category and contribution."}</span></label>
            <label className="block text-small font-medium">{fr ? "Ordre d'affichage" : "Display order"}<input type="number" min={1} className={input + " w-28"} value={link.displayOrder} onChange={(e) => setLink({ displayOrder: Number(e.target.value) })} /></label>
            {(link.categories.length > 0 || link.contribution) && !link.contributionDocumented && (
              <p className="text-caption font-medium text-status-warning">{fr ? "Une catégorie ou contribution non documentée empêche la publication." : "An undocumented category or contribution blocks publication."}</p>
            )}
          </fieldset>
          <label className="block text-small font-medium">{fr ? "Note interne (jamais publiée)" : "Internal note (never published)"}<textarea rows={2} className={input} value={p.adminNote ?? ""} onChange={(e) => setP({ ...p, adminNote: e.target.value || undefined })} /></label>
        </div>
        <div className="flex justify-end gap-2 border-t hairline px-6 py-4">
          <Button variant="secondary" onClick={onClose}>{fr ? "Annuler" : "Cancel"}</Button>
          <Button onClick={save} disabled={busy} aria-busy={busy}>{busy ? (fr ? "Enregistrement…" : "Saving…") : (fr ? "Enregistrer" : "Save")}</Button>
        </div>
      </div>
    </div>
  );
}
