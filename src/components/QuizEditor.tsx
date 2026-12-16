import type { Locale } from "@/i18n/locale";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { learningApi, type QuizDraft } from "@/lib/learning";
import { Button, btn } from "@/components/ui";
import { errMsg, inputCls } from "@/components/editorial";

type Draft = QuizDraft;
const blankOption = () => ({ label_fr: "", label_en: "", is_correct: false });
const blankQuestion = () => ({ prompt_fr: "", prompt_en: "", multiple: false, options: [blankOption(), blankOption()] });

/** Problems the server would refuse, shown before saving. */
export function quizProblems(d: Draft, lang: Locale): string[] {
  const fr = lang === "fr", ar = lang === "ar";
  const out: string[] = [];
  if (!d.questions.length) out.push(ar ? "أضف سؤالًا واحدًا على الأقل" : fr ? "ajoutez au moins une question" : "add at least one question");
  d.questions.forEach((q, i) => {
    const n = i + 1;
    if (!q.prompt_fr.trim() && !q.prompt_en.trim()) out.push(ar ? `السؤال ${n}: نص السؤال ناقص` : fr ? `question ${n} : énoncé manquant` : `question ${n}: prompt missing`);
    else if (!q.prompt_fr.trim() || !q.prompt_en.trim()) out.push(ar ? `السؤال ${n}: نص السؤال بلغة واحدة فقط` : fr ? `question ${n} : énoncé dans une seule langue` : `question ${n}: prompt in one language only`);
    if (q.options.length < 2) out.push(ar ? `السؤال ${n}: خياران على الأقل` : fr ? `question ${n} : au moins deux réponses` : `question ${n}: at least two options`);
    if (q.options.some((o) => !o.label_fr.trim() && !o.label_en.trim())) out.push(ar ? `السؤال ${n}: خيار بلا نص` : fr ? `question ${n} : réponse sans texte` : `question ${n}: option without text`);
    const right = q.options.filter((o) => o.is_correct).length;
    if (right === 0) out.push(ar ? `السؤال ${n}: حدّد الإجابة الصحيحة` : fr ? `question ${n} : cochez la bonne réponse` : `question ${n}: tick the right answer`);
    if (!q.multiple && right > 1) out.push(ar ? `السؤال ${n}: يُنتظر إجابة صحيحة واحدة فقط` : fr ? `question ${n} : une seule bonne réponse attendue` : `question ${n}: only one right answer expected`);
  });
  return out;
}
/** Only blocking problems (one-language prompts are allowed, as for modules). */
const blocking = (p: string) => !/une seule langue|one language only/.test(p);

/**
 * Staff editor for a module quiz, answer key included. Saved in one server-side transaction
 * (save_quiz). The key is visible here only: learners never receive it.
 */
export function QuizEditor({ moduleId, onSaved, onCancel }: { moduleId: string; onSaved: (text: string) => void; onCancel: () => void }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const [d, setD] = useState<Draft | null>(null);
  const [exists, setExists] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    learningApi.staffQuiz(moduleId).then((q) => {
      setExists(!!q);
      setD(q ? { pass_mark: q.pass_mark, max_attempts: q.max_attempts, questions: q.quiz_questions.map((qq) => ({
        prompt_fr: qq.prompt_fr, prompt_en: qq.prompt_en, prompt_ar: qq.prompt_ar ?? "", multiple: qq.multiple,
        options: qq.quiz_options.map((o) => ({ label_fr: o.label_fr, label_en: o.label_en, label_ar: o.label_ar ?? "", is_correct: o.is_correct })) })) }
        : { pass_mark: 70, max_attempts: 3, questions: [blankQuestion()] });
    }, (e) => setErr(errMsg(e, lang)));
  }, [moduleId, fr]);

  if (!d) return <p className="text-small text-ink-secondary">{err ?? (ar ? "جارٍ تحميل الاختبار…" : fr ? "Chargement du quiz…" : "Loading quiz…")}</p>;

  const setQ = (i: number, patch: Partial<Draft["questions"][number]>) => setD({ ...d, questions: d.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) });
  const setO = (i: number, k: number, patch: Partial<Draft["questions"][number]["options"][number]>) =>
    setQ(i, { options: d.questions[i].options.map((o, j) => (j === k ? { ...o, ...patch } : (patch.is_correct && !d.questions[i].multiple ? { ...o, is_correct: false } : o))) });
  const problems = quizProblems(d, lang);
  const blockers = problems.filter(blocking);

  const save = async () => {
    if (blockers.length) { setErr((ar ? "للتصحيح: " : fr ? "À corriger : " : "To fix: ") + blockers.join(" ; ")); return; }
    setBusy(true); setErr(null);
    try {
      await learningApi.saveQuiz(moduleId, { ...d, questions: d.questions.map((q) => ({ ...q, prompt_fr: q.prompt_fr.trim(), prompt_en: q.prompt_en.trim(), prompt_ar: q.prompt_ar?.trim() || null,
        options: q.options.map((o) => ({ ...o, label_fr: o.label_fr.trim(), label_en: o.label_en.trim(), label_ar: o.label_ar?.trim() || null })) })) });
      onSaved(ar ? "حُفظ الاختبار." : fr ? "Quiz enregistré." : "Quiz saved.");
    } catch (e) { setErr(errMsg(e, lang)); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!confirm(ar ? "حذف هذا الاختبار ومحاولات المتعلمين؟" : fr ? "Supprimer ce quiz et les tentatives des apprenant·es ?" : "Delete this quiz and learners' attempts?")) return;
    setBusy(true);
    try { await learningApi.deleteQuiz(moduleId); onSaved(ar ? "حُذف الاختبار." : fr ? "Quiz supprimé." : "Quiz deleted."); }
    catch (e) { setErr(errMsg(e, lang)); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4 rounded-md border border-forest/40 bg-ivory p-4">
      <div className="flex flex-wrap items-end gap-4">
        <label className="block text-caption font-medium">{ar ? "علامة النجاح (%)" : fr ? "Seuil de réussite (%)" : "Pass mark (%)"}
          <input type="number" min={50} max={100} step={5} className={inputCls + " w-28"} value={d.pass_mark} onChange={(e) => setD({ ...d, pass_mark: Math.min(100, Math.max(50, Number(e.target.value) || 70)) })} /></label>
        <label className="block text-caption font-medium">{ar ? "عدد المحاولات المسموح بها" : fr ? "Tentatives autorisées" : "Attempts allowed"}
          <input type="number" min={1} max={10} className={inputCls + " w-28"} value={d.max_attempts} onChange={(e) => setD({ ...d, max_attempts: Math.min(10, Math.max(1, Number(e.target.value) || 3)) })} /></label>
        <p className="text-caption text-ink-secondary">{ar ? "يتم التصحيح على الخادم؛ لا يرى المتعلمون الإجابات الصحيحة أبدًا." : fr ? "La correction se fait sur le serveur ; les apprenant·es ne voient jamais les bonnes réponses." : "Grading happens on the server; learners never see the right answers."}</p>
      </div>

      <ol className="space-y-4">
        {d.questions.map((q, i) => (
          <li key={i} className="space-y-3 rounded-md border hairline bg-surface p-3">
            <fieldset className="space-y-3">
              <legend className="text-small font-semibold">{ar ? `السؤال ${i + 1}` : fr ? `Question ${i + 1}` : `Question ${i + 1}`}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-caption font-medium">{ar ? "نص السؤال (FR)" : fr ? "Énoncé (FR)" : "Prompt (FR)"}<textarea lang="fr" rows={2} maxLength={1000} className={inputCls} value={q.prompt_fr} onChange={(e) => setQ(i, { prompt_fr: e.target.value })} /></label>
                <label className="block text-caption font-medium">{ar ? "نص السؤال (EN)" : fr ? "Énoncé (EN)" : "Prompt (EN)"}<textarea lang="en" rows={2} maxLength={1000} className={inputCls} value={q.prompt_en} onChange={(e) => setQ(i, { prompt_en: e.target.value })} /></label>
                <label className="block text-caption font-medium">{ar ? "نص السؤال (AR، اختياري)" : fr ? "Énoncé (AR, facultatif)" : "Prompt (AR, optional)"}<textarea lang="ar" dir="rtl" rows={2} maxLength={1000} className={inputCls} value={q.prompt_ar ?? ""} onChange={(e) => setQ(i, { prompt_ar: e.target.value })} /></label>
              </div>
              <label className="flex items-center gap-2 text-caption">
                <input type="checkbox" className="size-4 accent-canopy" checked={q.multiple}
                  onChange={(e) => setQ(i, { multiple: e.target.checked, options: e.target.checked ? q.options : q.options.map((o, k) => ({ ...o, is_correct: o.is_correct && k === q.options.findIndex((x) => x.is_correct) })) })} />
                {ar ? "أكثر من إجابة صحيحة" : fr ? "Plusieurs bonnes réponses possibles" : "More than one right answer"}
              </label>
              <ul className="space-y-2">
                {q.options.map((o, k) => (
                  <li key={k} className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
                    <label className="block text-caption font-medium">{ar ? `الخيار ${k + 1} (FR)` : fr ? `Réponse ${k + 1} (FR)` : `Option ${k + 1} (FR)`}<input lang="fr" maxLength={500} className={inputCls} value={o.label_fr} onChange={(e) => setO(i, k, { label_fr: e.target.value })} /></label>
                    <label className="block text-caption font-medium">{ar ? `الخيار ${k + 1} (EN)` : fr ? `Réponse ${k + 1} (EN)` : `Option ${k + 1} (EN)`}<input lang="en" maxLength={500} className={inputCls} value={o.label_en} onChange={(e) => setO(i, k, { label_en: e.target.value })} /></label>
                    <label className="block text-caption font-medium">{ar ? `الخيار ${k + 1} (AR، اختياري)` : fr ? `Réponse ${k + 1} (AR, facultatif)` : `Option ${k + 1} (AR, optional)`}<input lang="ar" dir="rtl" maxLength={500} className={inputCls} value={o.label_ar ?? ""} onChange={(e) => setO(i, k, { label_ar: e.target.value })} /></label>
                    <label className="flex items-center gap-1.5 pb-2 text-caption font-medium">
                      <input type={q.multiple ? "checkbox" : "radio"} name={`key-${i}`} className="size-4 accent-canopy" checked={o.is_correct} onChange={(e) => setO(i, k, { is_correct: e.target.checked })} />
                      {ar ? "إجابة صحيحة" : fr ? "Bonne réponse" : "Right answer"}
                    </label>
                    <button type="button" className={btn("ghost", "sm")} disabled={q.options.length <= 2} onClick={() => setQ(i, { options: q.options.filter((_, j) => j !== k) })}>
                      <Trash2 aria-hidden className="size-3.5" /><span className="sr-only">{ar ? `حذف الخيار ${k + 1} من السؤال ${i + 1}` : fr ? `Supprimer la réponse ${k + 1} de la question ${i + 1}` : `Remove option ${k + 1} of question ${i + 1}`}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" size="sm" disabled={q.options.length >= 8} onClick={() => setQ(i, { options: [...q.options, blankOption()] })}><Plus aria-hidden className="size-3.5" />{ar ? "إضافة خيار" : fr ? "Ajouter une réponse" : "Add an option"}</Button>
                <Button variant="ghost" size="sm" disabled={d.questions.length <= 1} onClick={() => setD({ ...d, questions: d.questions.filter((_, j) => j !== i) })}><Trash2 aria-hidden className="size-3.5" />{ar ? `حذف السؤال ${i + 1}` : fr ? `Supprimer la question ${i + 1}` : `Delete question ${i + 1}`}</Button>
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      <Button variant="secondary" size="sm" disabled={d.questions.length >= 30} onClick={() => setD({ ...d, questions: [...d.questions, blankQuestion()] })}><Plus aria-hidden className="size-3.5" />{ar ? "إضافة سؤال" : fr ? "Ajouter une question" : "Add a question"}</Button>

      {problems.length > 0 && <p className="text-caption text-status-warning">{(ar ? "للتحقق: " : fr ? "À vérifier : " : "To check: ") + problems.join(" ; ")}</p>}
      {err && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{err}</div>}
      <div className="flex flex-wrap justify-between gap-2">
        {exists ? <Button variant="ghost" size="sm" disabled={busy} onClick={remove}><Trash2 aria-hidden className="size-3.5" />{ar ? "حذف الاختبار" : fr ? "Supprimer le quiz" : "Delete quiz"}</Button> : <span />}
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel}>{ar ? "إلغاء" : fr ? "Annuler" : "Cancel"}</Button>
          <Button size="sm" disabled={busy} aria-busy={busy} onClick={save}>{ar ? "حفظ الاختبار" : fr ? "Enregistrer le quiz" : "Save quiz"}</Button>
        </div>
      </div>
    </div>
  );
}
