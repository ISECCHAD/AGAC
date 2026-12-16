import type { Locale } from "@/i18n/locale";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { BACKEND, getSupabase } from "./supabase";
import { partnerStore } from "./partnerStore";

export type AppRole = "learner" | "leader" | "researcher" | "expert" | "trainer" | "partner" | "editor" | "admin";
export type Profile = {
  id: string; display_name: string; preferred_locale: Locale; country_code: string | null; bio: string | null;
  visibility: "private" | "members" | "public"; consent_directory: boolean; consent_messaging: boolean;
  headline?: string | null; organisation?: string | null; expertise?: string[]; languages?: string[];
};
type Result = { error?: string };

type AuthState = {
  /** false when no auth backend is configured: the UI must say so instead of showing dead forms */
  available: boolean;
  loading: boolean;
  session: Session | null;
  email: string | null;
  profile: Profile | null;
  roles: AppRole[];
  isStaff: boolean;
  isAdmin: boolean;
  signIn(email: string, password: string): Promise<Result>;
  sendMagicLink(email: string, redirectTo: string): Promise<Result>;
  signUp(email: string, password: string, displayName: string, locale: Locale, redirectTo: string): Promise<Result & { needsConfirmation?: boolean }>;
  resetPassword(email: string, redirectTo: string): Promise<Result>;
  signOut(): Promise<void>;
  updateProfile(patch: Partial<Omit<Profile, "id">>): Promise<Result>;
  refresh(): Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function AuthProvider({ children }: { children: ReactNode }) {
  const available = BACKEND === "supabase";
  const [loading, setLoading] = useState(available);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);

  const loadUser = useCallback(async (s: Session | null) => {
    setSession(s);
    if (!s) { setProfile(null); setRoles([]); return; }
    const sb = await getSupabase();
    const [p, r] = await Promise.all([
      sb.from("profiles").select("*").eq("id", s.user.id).maybeSingle(),
      sb.from("user_roles").select("role").eq("user_id", s.user.id),
    ]);
    setProfile((p.data as Profile) ?? null);
    setRoles(((r.data ?? []) as { role: AppRole }[]).map((x) => x.role));
  }, []);

  useEffect(() => {
    if (!available) return;
    let unsub: (() => void) | undefined;
    getSupabase().then(async (sb) => {
      const { data } = await sb.auth.getSession();
      await loadUser(data.session).catch(() => {});
      setLoading(false);
      const sub = sb.auth.onAuthStateChange((event, s) => {
        // Defer DB calls out of the auth callback (supabase-js recommendation).
        setTimeout(() => { void loadUser(s); if (event === "SIGNED_OUT") partnerStore.invalidate(); }, 0);
      });
      unsub = () => sub.data.subscription.unsubscribe();
    }).catch(() => setLoading(false));
    return () => unsub?.();
  }, [available, loadUser]);

  const value = useMemo<AuthState>(() => ({
    available, loading, session, profile, roles,
    email: session?.user.email ?? null,
    isStaff: roles.includes("admin") || roles.includes("editor"),
    isAdmin: roles.includes("admin"),
    async signIn(email, password) {
      try { const sb = await getSupabase(); const { error } = await sb.auth.signInWithPassword({ email, password }); return error ? { error: error.message } : {}; }
      catch (e) { return { error: msg(e) }; }
    },
    async sendMagicLink(email, redirectTo) {
      try { const sb = await getSupabase(); const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo, shouldCreateUser: false } }); return error ? { error: error.message } : {}; }
      catch (e) { return { error: msg(e) }; }
    },
    async signUp(email, password, displayName, locale, redirectTo) {
      try {
        const sb = await getSupabase();
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: displayName, locale }, emailRedirectTo: redirectTo } });
        if (error) return { error: error.message };
        return { needsConfirmation: !data.session };
      } catch (e) { return { error: msg(e) }; }
    },
    async resetPassword(email, redirectTo) {
      try { const sb = await getSupabase(); const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo }); return error ? { error: error.message } : {}; }
      catch (e) { return { error: msg(e) }; }
    },
    async signOut() { const sb = await getSupabase(); await sb.auth.signOut(); partnerStore.invalidate(); },
    async updateProfile(patch) {
      if (!session) return { error: "not_signed_in" };
      try {
        const sb = await getSupabase();
        const { data, error } = await sb.from("profiles").update(patch).eq("id", session.user.id).select("*").single();
        if (error) return { error: error.message };
        setProfile(data as Profile); return {};
      } catch (e) { return { error: msg(e) }; }
    },
    refresh: () => loadUser(session),
  }), [available, loading, session, profile, roles, loadUser]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}
