import type { Locale } from "@/i18n/locale";
import type { L } from "@/i18n/locale";
import { useId, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, CircleAlert, ListChecks, XCircle } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { learningApi, pick, type Attempt, type Quiz, type QuizResult } from "@/lib/learning";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";

const ERRORS: Record<string, L> = {
  "No attempts left": { fr: "Vous n'avez plus de tentative pour ce quiz. Contactez l'équipe AGAC pour en obtenir de nouvelles.", en: "You have no attempts left for this quiz. Contact the AGAC team to be granted more.", ar: "لم تعد لديك محاولات لهذا الاختبار. تواصل مع فريق AGAC للحصول على محاولات إضافية." },
  "Quiz already passed": { fr: "Vous avez déjà réussi ce quiz.", en: "You have already passed this quiz.", ar: "لقد نجحت في هذا الاختبار من قبل." },
  "Enrol in the course to take this quiz": { fr: "Inscrivez-vous à la formation pour passer ce quiz.", en: "Enrol in the course to take this quiz.", ar: "سجّل في الدورة لإجراء هذا الاختبار." },
};
export const tr = (msg: string, lang: Locale) => {
  const hit = Object.keys(ERRORS).find((k) => msg.includes(k));
  return hit ? ERRORS[hit][lang] : msg;
};

/**
 * A module quiz. Answers are sent to the server, which grades them against an answer key
 * learners cannot read, and records the attempt. The result says which questions were
 * right, never which options were.
 */
export function QuizPanel({ quiz, attempts, onDone }: { quiz: Quiz; attempts: Attempt[]; onDone: () => void }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const mine = attempts.filter((a) => a.quiz_id === quiz.id);
  const passed = mine.find((a) => a.passed);
  const left = quiz.max_attempts - mine.length;
  const n = quiz.quiz_questions.length;

  if (passed) {
    return (
      <p className="flex items-center gap-2 rounded-md bg-forest/[0.07] px-3 py-2 text-small font-medium text-forest">
        <CheckCircle2 aria-hidden className="size-4" />
        {ar ? `نجحت في الاختبار بنسبة ${passed.score_pct}%` : fr ? `Quiz réussi, ${passed.score_pct} %` : `Quiz passed, ${passed.score_pct}%`}
      </p>
    );
  }

  const toggle = (qid: string, oid: string, multiple: boolean, on: boolean) => {
    setAnswers((a) => {
      const cur = a[qid] ?? [];
      return { ...a, [qid]: multiple ? (on ? [...cur, oid] : cur.filter((x) => x !== oid)) : [oid] };
    });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const missing = quiz.quiz_questions.findIndex((q) => !(answers[q.id]?.length));
    if (missing >= 0) {
      setError(ar ? `أجب عن السؤال ${missing + 1} قبل الإرسال.` : fr ? `Répondez à la question ${missing + 1} avant de valider.` : `Answer question ${missing + 1} before submitting.`);
      formRef.current?.querySelector<HTMLInputElement>(`[name="${uid}-${quiz.quiz_questions[missing].id}"]`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const r = await learningApi.submitQuiz(quiz.id, answers);
      setResult(r);
      if (r.passed) onDone();
      else { setAnswers({}); onDone(); }
    } catch (err) {
      setError(tr(err instanceof Error ? err.message : String(err), lang));
    } finally { setBusy(false); }
  };

  return (
    <section aria-labelledby={`${uid}-title`} className="space-y-4 rounded-lg border hairline bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`${uid}-title`} className="flex items-center gap-2 font-display text-body font-semibold"><ListChecks aria-hidden className="size-4 text-forest" />{ar ? "اختبار الوحدة" : fr ? "Quiz du module" : "Module quiz"}</h3>
        <p className="text-caption text-ink-secondary">
          {ar ? `عدد الأسئلة: ${n} · علامة النجاح ${quiz.pass_mark}% · المحاولات المتبقية: ${Math.max(left, 0)}` : fr ? `${n} question${n > 1 ? "s" : ""} · réussite à ${quiz.pass_mark} % · ${Math.max(left, 0)} tentative${left > 1 ? "s" : ""} restante${left > 1 ? "s" : ""}`
              : `${n} question${n > 1 ? "s" : ""} · pass mark ${quiz.pass_mark}% · ${Math.max(left, 0)} attempt${left === 1 ? "" : "s"} left`}
        </p>
      </div>

      <div role="status" aria-live="polite">
        {result && (
          <div className={cn("space-y-2 rounded-md px-3 py-2 text-small", result.passed ? "bg-forest/[0.07] text-forest" : "bg-status-warning/10 text-ink")}>
            <p className="flex items-center gap-2 font-semibold">
              {result.passed ? <CheckCircle2 aria-hidden className="size-4" /> : <CircleAlert aria-hidden className="size-4 text-status-warning" />}
              {result.passed
                ? (ar ? `ناجح: ${result.score_pct}%.` : fr ? `Réussi : ${result.score_pct} %.` : `Passed: ${result.score_pct}%.`)
                : (ar ? `النتيجة: ${result.score_pct}%. يلزم ${result.pass_mark}% للنجاح.` : fr ? `Score : ${result.score_pct} %. Il faut ${result.pass_mark} % pour réussir.` : `Score: ${result.score_pct}%. ${result.pass_mark}% is needed to pass.`)}
            </p>
            {!result.passed && (
              <ul className="space-y-0.5">
                {quiz.quiz_questions.map((q, i) => (
                  <li key={q.id} className="flex items-center gap-1.5">
                    {result.questions[q.id] ? <CheckCircle2 aria-hidden className="size-3.5 text-forest" /> : <XCircle aria-hidden className="size-3.5 text-status-error" />}
                    {ar ? `السؤال ${i + 1}: ${result.questions[q.id] ? "صحيح" : "يحتاج إلى مراجعة"}` : fr ? `Question ${i + 1} : ${result.questions[q.id] ? "juste" : "à revoir"}` : `Question ${i + 1}: ${result.questions[q.id] ? "right" : "to review"}`}
                  </li>
                ))}
              </ul>
            )}
            {!result.passed && <p>{result.attempts_left > 0
              ? (ar ? `راجع الوحدة ثم أعد المحاولة. المحاولات المتبقية: ${result.attempts_left}.` : fr ? `Relisez le module, puis réessayez. Tentatives restantes : ${result.attempts_left}.` : `Review the module, then try again. Attempts left: ${result.attempts_left}.`)
              : (ar ? "لم تعد لديك محاولات. تواصل مع فريق AGAC." : fr ? "Vous n'avez plus de tentative. Contactez l'équipe AGAC." : "You have no attempts left. Contact the AGAC team.")}</p>}
          </div>
        )}
        {error && <p className="text-small text-status-error">{error}</p>}
      </div>

      {left > 0 && !result?.passed && (
        <form ref={formRef} onSubmit={submit} noValidate className="space-y-5">
          {quiz.quiz_questions.map((q, i) => {
            const p = pick({ title_fr: q.prompt_fr, title_en: q.prompt_en, title_ar: q.prompt_ar }, lang);
            return (
              <fieldset key={q.id} className="space-y-2">
                <legend className="mb-1 text-small font-semibold" lang={p.lang}>
                  {i + 1}. {p.text}
                  {q.multiple && <span className="ms-1 font-normal text-ink-secondary">{ar ? "(قد تكون أكثر من إجابة صحيحة)" : fr ? "(plusieurs réponses possibles)" : "(more than one answer may be right)"}</span>}
                </legend>
                {q.quiz_options.map((o) => {
                  const l = pick({ title_fr: o.label_fr, title_en: o.label_en, title_ar: o.label_ar }, lang);
                  const checked = (answers[q.id] ?? []).includes(o.id);
                  return (
                    <label key={o.id} className={cn("flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2 text-small transition-colors",
                      checked ? "border-forest bg-forest/[0.05]" : "hairline hover:bg-sand/40")}>
                      <input type={q.multiple ? "checkbox" : "radio"} name={`${uid}-${q.id}`} value={o.id} checked={checked} disabled={busy}
                        onChange={(e) => toggle(q.id, o.id, q.multiple, e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-canopy" />
                      <span lang={l.lang}>{l.text}</span>
                    </label>
                  );
                })}
              </fieldset>
            );
          })}
          <Button type="submit" disabled={busy} aria-busy={busy}>{ar ? "إرسال إجاباتي" : fr ? "Valider mes réponses" : "Submit my answers"}</Button>
        </form>
      )}
      {left <= 0 && !result && <p className="text-small text-ink-secondary">{ar ? "لم تعد لديك محاولات لهذا الاختبار. تواصل مع فريق AGAC للحصول على محاولات إضافية." : fr ? "Vous n'avez plus de tentative pour ce quiz. Contactez l'équipe AGAC pour en obtenir de nouvelles." : "You have no attempts left for this quiz. Contact the AGAC team to be granted more."}</p>}
    </section>
  );
}
