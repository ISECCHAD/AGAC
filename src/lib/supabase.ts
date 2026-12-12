import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase is enabled when both public variables are set (see .env.example).
 * The anon key is designed to be public: all protection comes from RLS policies
 * (supabase/migrations). NEVER put the service_role key in a VITE_ variable.
 */
export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, "");
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const BACKEND: "supabase" | "local" = SUPABASE_URL && SUPABASE_ANON_KEY ? "supabase" : "local";

let clientPromise: Promise<SupabaseClient> | null = null;
/** Loads supabase-js on demand so the local build stays lightweight. */
export function getSupabase(): Promise<SupabaseClient> {
  if (BACKEND !== "supabase") return Promise.reject(new Error("Supabase is not configured"));
  clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }),
  );
  return clientPromise;
}

/** Resolves a media path to a URL: static site assets start with "/", others live in the public 'logos' bucket. */
export const logoUrl = (path: string | null | undefined) =>
  !path ? "" : path.startsWith("/") || path.startsWith("data:") || path.startsWith("http") ? path : `${SUPABASE_URL}/storage/v1/object/public/logos/${path.split("/").map(encodeURIComponent).join("/")}`;
