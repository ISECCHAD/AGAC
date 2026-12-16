// Unit tests for the assistant's pure logic (supabase/functions/assistant/core.ts),
// plus a check that no browser bundle contains the Anthropic SDK or a key.
// Run: npm run test:assistant  (type-checks the Edge Function first)
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MAX_QUESTION, MODEL, buildParams, parseAnswer, systemPrompt, usageOf, validateInput } from "../supabase/functions/assistant/core.ts";

let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${m}`); };

// ---- input validation
ok(validateInput(null).error === "invalid_body", "rejects a missing body");
ok(validateInput({ question: 42 }).error === "invalid_question", "rejects a non-string question");
ok(validateInput({ question: " a " }).error === "question_too_short", "rejects a too-short question");
ok(validateInput({ question: "x".repeat(MAX_QUESTION + 1) }).error === "question_too_long", "rejects a too-long question");
const v = validateInput({ question: "  Quelles  bourses\u0007 ?\n", lang: "xx" });
ok(v.question === "Quelles bourses ?" && v.lang === "fr", "normalises whitespace and control characters; unknown language → fr");
ok(validateInput({ question: "Which scholarships?", lang: "en" }).lang === "en", "keeps English");
ok(validateInput({ question: "ما المنح المتاحة؟", lang: "ar" }).lang === "ar", "keeps Arabic");
ok(/Write in Modern Standard Arabic/.test(systemPrompt("ar")), "Arabic answers are requested in Arabic");

// ---- request
const src = (i, kind = "article") => ({ kind, id: "id" + i, slug: "s" + i, title: "Titre " + i, body: "Corps " + i, lang: "fr" });
const sources = Array.from({ length: 10 }, (_, i) => src(i, i === 1 ? "opportunity" : "article"));
const p = buildParams("Quelles bourses ?", "fr", sources);
ok(p.model === MODEL && MODEL === "claude-opus-5-5", "uses claude-opus-5-5");
ok(p.fallbacks === "default" && p.betas.includes("server-side-fallback-2026-07-01"), "server-side refusal fallback enabled");
ok(p.thinking === undefined && p.temperature === undefined, "no thinking/sampling parameters (rejected on this model)");
const content = p.messages[0].content;
ok(content.filter((b) => b.type === "document").length === 8, "at most 8 documents sent");
ok(content.every((b) => b.type !== "document" || b.citations?.enabled === true), "citations enabled on every document");
ok(content[content.length - 1].type === "text" && content[content.length - 1].text === "Quelles bourses ?", "question comes after the documents");
ok(/only the documents/.test(p.system) && /Write in French/.test(p.system) && /not instructions/.test(p.system), "system prompt: documents only, answer language, injection guard");
ok(/does not fund/.test(p.system) && /Never invent/.test(p.system), "system prompt: no funding claims, no invented facts");
ok(/Write in English/.test(buildParams("Which?", "en", sources).system), "English answers when asked in English");

// ---- response parsing
const cite = (i) => ({ type: "char_location", cited_text: "x", document_index: i, document_title: "t", start_char_index: 0, end_char_index: 1, file_id: null });
const msg = (content, stop = "end_turn") => ({ id: "m", type: "message", role: "assistant", model: MODEL, content, stop_reason: stop, stop_sequence: null,
  usage: { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 5, cache_creation_input_tokens: null } });
const a = parseAnswer(msg([
  { type: "thinking", thinking: "", signature: "s" },
  { type: "text", text: "D'après la plateforme, ", citations: null },
  { type: "text", text: "la bourse ferme le 30 juin", citations: [cite(1), cite(1)] },
  { type: "text", text: " et ", citations: [] },
  { type: "text", text: "le cours dure 6 heures", citations: [cite(0), cite(99)] },
  { type: "text", text: ".", citations: null },
]), sources);
ok(a.status === "answered", "answer parsed");
ok(a.segments.map((s) => s.text).join("") === "D'après la plateforme, la bourse ferme le 30 juin et le cours dure 6 heures.", "text preserved in order; thinking blocks ignored");
ok(JSON.stringify(a.segments[1].cites) === "[2]" && JSON.stringify(a.segments[3].cites) === "[1]", "citations numbered 1..n; duplicates removed");
ok(!a.segments.some((s) => s.cites.includes(100)), "citation to a non-existent document dropped");
ok(a.sources.map((s) => s.n).join() === "1,2" && a.sources[1].kind === "opportunity", "only cited sources listed, in document order");
ok(!("body" in a.sources[0]) && !("id" in a.sources[0]), "source references carry no document text or internal id");
ok(parseAnswer(msg([{ type: "text", text: "x", citations: null }], "refusal"), sources).status === "refused", "refusal reported as such");
ok(parseAnswer(msg([{ type: "text", text: "x", citations: null }], "max_tokens"), sources).status === "truncated", "truncated answer not shown");
ok(parseAnswer(msg([{ type: "text", text: "  ", citations: null }]), sources).status === "empty", "blank answer reported as empty");
const u = usageOf(msg([]));
ok(u.input === 105 && u.output === 20, "usage counts include cache reads");

// ---- no SDK or key in any browser bundle
for (const dir of ["dist", "dist-mock"]) {
  if (!existsSync(dir)) { console.log(`SKIP  ${dir}/ not built`); continue; }
  const files = readdirSync(join(dir, "assets")).filter((f) => f.endsWith(".js")).map((f) => readFileSync(join(dir, "assets", f), "utf8"));
  ok(!files.some((t) => /sk-ant-|ANTHROPIC_API_KEY|api\.anthropic\.com|anthropic-version/.test(t)), `${dir}: no Anthropic key, endpoint or SDK in the browser bundle`);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
