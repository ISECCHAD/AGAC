import type { Locale } from "@/i18n/locale";
import type { ReactNode } from "react";
import { Archive, Eye, Send, X } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { STATUS_LABEL } from "@/content/partners.seed";
import type { EditorialStatus } from "@/lib/content";
import { EmptyState, Notice, Section, btn } from "@/components/ui";
import { cn } from "@/lib/cn";

export const STATUS_STYLE: Record<EditorialStatus, string> = {
  draft: "border-line-strong/60 text-ink-secondary border-dashed",
  pending_validation: "border-status-warning/40 text-status-warning bg-status-warning/[0.06]",
  published: "border-forest/40 text-forest bg-forest/[0.06]",
  archived: "border-line-strong/40 text-ink-secondary bg-graphite/[0.04]",
};

export function StatusBadge({ s }: { s: EditorialStatus }) {
  const { t } = useLocale();
  return <span className={cn("inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-caption font-medium", STATUS_STYLE[s])}>{t(STATUS_LABEL[s])}</span>;
}

/** Workflow buttons. Publishing is shown to admins only; the database enforces it regardless. */
export function WorkflowActions({ status, isAdmin, blocked, onStatus }: { status: EditorialStatus; isAdmin: boolean; blocked?: string | null; onStatus: (s: EditorialStatus) => void }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  return (
    <>
      {status === "draft" && <button type="button" className={btn("secondary", "sm")} onClick={() => onStatus("pending_validation")}><Send aria-hidden className="size-3.5" />{ar ? "إرسال" : fr ? "Soumettre" : "Submit"}</button>}
      {status === "pending_validation" && isAdmin && (
        <button type="button" className={btn("primary", "sm")} disabled={!!blocked} title={blocked ?? undefined} onClick={() => onStatus("published")}><Eye aria-hidden className="size-3.5" />{ar ? "المصادقة والنشر" : fr ? "Valider & publier" : "Validate & publish"}</button>
      )}
      {status === "pending_validation" && <button type="button" className={btn("ghost", "sm")} onClick={() => onStatus("draft")}>{ar ? "إعادة إلى المسودة" : fr ? "Renvoyer en brouillon" : "Return to draft"}</button>}
      {status === "published" && <button type="button" className={btn("secondary", "sm")} onClick={() => onStatus("pending_validation")}>{ar ? "إلغاء النشر" : fr ? "Dépublier" : "Unpublish"}</button>}
      {status !== "archived" && <button type="button" className={btn("ghost", "sm")} onClick={() => onStatus("archived")}><Archive aria-hidden className="size-3.5" />{ar ? "أرشفة" : fr ? "Archiver" : "Archive"}</button>}
      {status === "archived" && <button type="button" className={btn("ghost", "sm")} onClick={() => onStatus("draft")}>{ar ? "استعادة" : fr ? "Restaurer" : "Restore"}</button>}
    </>
  );
}

export function ServerOnly({ title }: { title: string }) {
  const { lang } = useLocale();
  return (
    <Section>
      <EmptyState titleAs="h1" className="mx-auto max-w-lg" title={title}>
        {lang === "ar" ? "تتطلب أداة التحرير هذه خادم البنية التحتية (Supabase). راجع docs/SUPABASE-SETUP.md." : lang === "fr" ? "Cet outil éditorial nécessite le serveur de l'infrastructure (Supabase). Voir docs/SUPABASE-SETUP.md." : "This editorial tool requires the infrastructure server (Supabase). See docs/SUPABASE-SETUP.md."}
      </EmptyState>
    </Section>
  );
}

export function RoleNotice({ isAdmin }: { isAdmin: boolean }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  return (
    <Notice tone="integrity" className="mb-6" title={ar ? "مسار التحرير" : fr ? "Flux éditorial" : "Editorial workflow"}>
      {ar ? "مسودة ← في انتظار المصادقة ← منشور ← مؤرشف. " : fr ? "Brouillon → En attente de validation → Publié → Archivé. " : "Draft → Pending validation → Published → Archived. "}
      {isAdmin
        ? (ar ? "بصفتك مسؤولًا، تصادق على المحتوى وتنشره." : fr ? "En tant qu'administrateur·rice, vous validez et publiez." : "As an administrator, you validate and publish.")
        : (ar ? "بصفتك محرّرًا، تكتب المحتوى وترسله؛ ويصادق عليه مسؤول. تعديل محتوى منشور يعيده إلى المصادقة." : fr ? "En tant qu'éditeur·rice, vous rédigez et soumettez ; un·e administrateur·rice valide. Modifier un contenu publié le renvoie en validation." : "As an editor, you write and submit; an administrator validates. Editing published content sends it back to validation.")}
    </Notice>
  );
}

export function Drawer({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer: ReactNode }) {
  const { lang } = useLocale();
  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-labelledby="drawer-title" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="absolute inset-0 bg-graphite/40" onClick={onClose} />
      <div className="absolute inset-y-0 end-0 flex w-[min(46rem,100%)] flex-col bg-surface shadow-lg">
        <div className="flex items-center justify-between border-b hairline px-6 py-4">
          <h2 id="drawer-title" className="text-h3">{title}</h2>
          <button type="button" className={btn("ghost", "sm")} onClick={onClose}><X aria-hidden className="size-4" /><span className="sr-only">{lang === "ar" ? "إغلاق" : lang === "fr" ? "Fermer" : "Close"}</span></button>
        </div>
        <div className="relative flex-1 space-y-5 overflow-y-auto px-4 py-6 sm:px-6">{children}</div>
        <div className="flex justify-end gap-2 border-t hairline px-6 py-4">{footer}</div>
      </div>
    </div>
  );
}

export const inputCls = "mt-1 block w-full rounded-md border border-line-strong bg-surface-elevated px-3 py-2 text-small";
export const errMsg = (e: unknown, lang: Locale) => {
  const fr = lang === "fr", ar = lang === "ar";
  return (ar ? "رفضه الخادم: " : fr ? "Refusé par le serveur : " : "Refused by the server: ") + (e instanceof Error ? e.message : String(e));
};
/** "a, b ,c" → ["a","b","c"] */
export const splitList = (s: string) => s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
