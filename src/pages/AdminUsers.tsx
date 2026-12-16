import { useCallback, useEffect, useState } from "react";
import { Users } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { useAuth, type AppRole } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { RequireAuth, ROLE_LABEL } from "@/components/auth";
import { EmptyState, Notice, Section } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { PageLoading } from "./PageLoading";

const ROLES: AppRole[] = ["learner", "leader", "researcher", "expert", "trainer", "partner", "editor", "admin"];
type Row = { id: string; display_name: string; country_code: string | null; created_at: string; roles: AppRole[] };

export default function AdminUsers() {
  return <RequireAuth need="admin"><Inner /></RequireAuth>;
}

function Inner() {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const sb = await getSupabase();
      const [p, r] = await Promise.all([
        sb.from("profiles").select("id, display_name, country_code, created_at").order("created_at", { ascending: false }),
        sb.from("user_roles").select("user_id, role"),
      ]);
      if (p.error || r.error) throw new Error((p.error ?? r.error)!.message);
      const byUser = new Map<string, AppRole[]>();
      (r.data as { user_id: string; role: AppRole }[]).forEach((x) => byUser.set(x.user_id, [...(byUser.get(x.user_id) ?? []), x.role]));
      setRows((p.data as Omit<Row, "roles">[]).map((u) => ({ ...u, roles: byUser.get(u.id) ?? [] })));
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }, []);
  useEffect(() => { if (auth.available) void load(); }, [auth.available, load]);

  if (!auth.available) {
    return <Section><EmptyState titleAs="h1" className="mx-auto max-w-lg" icon={Users} title={ar ? "إدارة المستخدمين غير متاحة" : fr ? "Gestion des utilisateurs indisponible" : "User management unavailable"}>{ar ? "تتطلب خادم المصادقة (Supabase)." : fr ? "Nécessite le serveur d'authentification (Supabase)." : "Requires the authentication server (Supabase)."}</EmptyState></Section>;
  }

  async function toggle(u: Row, role: AppRole, on: boolean) {
    const sb = await getSupabase();
    const res = on ? await sb.from("user_roles").insert({ user_id: u.id, role }) : await sb.from("user_roles").delete().match({ user_id: u.id, role });
    if (res.error) setFlash((ar ? "رفضه الخادم: " : fr ? "Refusé par le serveur : " : "Refused by the server: ") + res.error.message);
    else setFlash(`${u.display_name}, ${ROLE_LABEL[role][lang]} ${on ? (ar ? "مُنح" : fr ? "attribué" : "granted") : (ar ? "أُزيل" : fr ? "retiré" : "removed")}`);
    await load();
  }

  return (
    <>
      <Seo title={ar ? "المستخدمون والأدوار" : fr ? "Utilisateurs et rôles" : "Users and roles"} noindex />
      <Section className="!pt-8">
        <p className="eyebrow">Admin</p>
        <h1 className="mb-6 text-h1">{ar ? "المستخدمون والأدوار" : fr ? "Utilisateurs et rôles" : "Users and roles"}</h1>
        <Notice tone="integrity" className="mb-6">
          {ar ? "يُسجَّل كل منح أو سحب لدور في سجل التدقيق. لا يمكنك سحب دور المسؤول من نفسك." : fr ? "Chaque attribution ou retrait de rôle est enregistré dans le journal d'audit. Vous ne pouvez pas retirer votre propre rôle d'administrateur." : "Every role grant or removal is recorded in the audit log. You cannot remove your own administrator role."}
        </Notice>
        <div role="status" aria-live="polite" className="min-h-[1.5rem] text-small font-medium text-forest">{flash}</div>
        {error && <div role="alert" className="mb-4 rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{error}</div>}
        {!rows && !error && <PageLoading />}
        {rows && rows.length === 0 && <EmptyState title={ar ? "لا يوجد مستخدمون" : fr ? "Aucun utilisateur" : "No users"} />}
        {rows && rows.length > 0 && (
          <div className="relative overflow-x-auto rounded-lg border hairline bg-surface-elevated">
            <table className="w-full min-w-[900px] text-start text-small">
              <caption className="sr-only">{ar ? "المستخدمون والأدوار" : fr ? "Utilisateurs et rôles" : "Users and roles"}</caption>
              <thead className="border-b hairline bg-ivory text-caption uppercase tracking-wide text-ink-secondary">
                <tr><th scope="col" className="p-3">{ar ? "عضو" : fr ? "Membre" : "Member"}</th>{ROLES.map((r) => <th key={r} scope="col" className="p-3 text-center">{ROLE_LABEL[r][lang]}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id} className="border-b hairline last:border-0">
                    <th scope="row" className="p-3 text-start font-medium">{u.display_name}<span className="block font-mono text-caption font-normal text-ink-secondary">{u.country_code ?? (ar ? "البلد غير محدد" : fr ? "pays n.d." : "country n/a")} · {u.created_at.slice(0, 10)}</span></th>
                    {ROLES.map((r) => {
                      const has = u.roles.includes(r);
                      const self = u.id === auth.session?.user.id && r === "admin";
                      return (
                        <td key={r} className="p-3 text-center">
                          <input type="checkbox" className="size-4 accent-canopy" checked={has} disabled={self}
                            aria-label={`${ROLE_LABEL[r][lang]}, ${u.display_name}`} onChange={(e) => toggle(u, r, e.target.checked)} />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
