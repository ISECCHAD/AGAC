// Supabase Edge Function `assistant` (Deno).
// The Anthropic API key lives ONLY here, as a function secret (ANTHROPIC_API_KEY);
// the browser calls this function with the user's session token and never sees the key.
//
// Flow: signed-in user → reserve one question (daily quota, in SQL) → full-text search of
// PUBLISHED platform content with the user's own rights (RLS) → if nothing relevant, say so
// without calling the model → otherwise ask Claude with those documents, citations on →
// return the cited answer and the list of cited sources. The question and the answer are
// not stored; only counts (tokens, sources, outcome) are recorded.
import Anthropic from "npm:@anthropic-ai/sdk@1.20.0";
import { createClient } from "npm:@supabase/supabase-js@2";
import { MAX_SOURCES, MODEL, buildParams, parseAnswer, usageOf, validateInput, type Source } from "./core.ts";

const allowed = (Deno.env.get("ASSISTANT_ALLOWED_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const cors = (origin: string | null): Record<string, string> => ({
  "Access-Control-Allow-Origin": !allowed.length ? "*" : origin && allowed.includes(origin) ? origin : allowed[0],
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

Deno.serve(async (req: Request) => {
  const headers = { ...cors(req.headers.get("origin")), "Content-Type": "application/json" };
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });

  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return reply(401, { error: "sign_in_required" });
  // The anon key + the user's token: every query below runs with the user's rights.
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: who, error: authError } = await sb.auth.getUser(auth.slice(7));
  if (authError || !who?.user) return reply(401, { error: "sign_in_required" });

  let input;
  try { input = validateInput(await req.json()); } catch { return reply(400, { error: "invalid_body" }); }
  if ("error" in input) return reply(400, { error: input.error });

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return reply(503, { error: "not_configured" });

  const claim = await sb.rpc("assistant_claim");
  if (claim.error) return /limit/i.test(claim.error.message) ? reply(429, { error: "quota" }) : reply(500, { error: "claim_failed" });
  const rid = claim.data as string;
  const record = (model: string, inp: number, out: number, n: number, outcome: string) =>
    sb.rpc("assistant_record", { rid, p_model: model, p_in: inp, p_out: out, p_sources: n, p_outcome: outcome });
  const remaining = async () => ((await sb.rpc("assistant_remaining")).data as number | null) ?? null;

  const found = await sb.rpc("assistant_search", { q: input.question, lim: MAX_SOURCES });
  if (found.error) { await record("", 0, 0, 0, "error"); return reply(500, { error: "search_failed" }); }
  const sources = (found.data ?? []) as Source[];
  if (!sources.length) {
    await record("", 0, 0, 0, "no_sources");
    return reply(200, { status: "no_sources", segments: [], sources: [], remaining: await remaining() });
  }

  const client = new Anthropic({ apiKey, timeout: 90_000, maxRetries: 1 });
  try {
    const message = await client.beta.messages.create(buildParams(input.question, input.lang, sources));
    const answer = parseAnswer(message, sources);
    const u = usageOf(message);
    await record(message.model ?? MODEL, u.input, u.output, answer.sources.length,
      answer.status === "answered" ? "answered" : answer.status === "refused" ? "refused" : "error");
    return reply(200, { ...answer, remaining: await remaining() });
  } catch (e) {
    await record(MODEL, 0, 0, 0, "error");
    if (e instanceof Anthropic.RateLimitError) return reply(503, { error: "busy" });
    if (e instanceof Anthropic.APIError) return reply(502, { error: "upstream", status: e.status ?? null });
    return reply(502, { error: "upstream" });
  }
});
