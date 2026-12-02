"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Bot, CheckCircle2, ChevronDown, Loader2, Save, Wand2 } from "lucide-react";
import type { FormState } from "@/app/actions/auth";
import { fmtScore } from "@/lib/utils";
import { submitKeep } from "@/lib/form-submit";

export type EssayItem = {
  answerId: string;
  n: number;
  question: string;
  rubric: string | null;
  points: number;
  text: string | null;
  score: number | null;
  comment: string | null;
  suggestion: { score: number; comment: string };
};

export function GradeForm({
  essays,
  teacherComment,
  action,
  nextHref,
}: {
  essays: EssayItem[];
  teacherComment: string | null;
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  nextHref: string | null;
}) {
  const [state, run, pending] = useActionState(action, undefined);
  const [scores, setScores] = useState<Record<string, string>>(() =>
    Object.fromEntries(essays.map((e) => [e.answerId, e.score === null ? "" : String(e.score)])),
  );
  const [comments, setComments] = useState<Record<string, string>>(() => Object.fromEntries(essays.map((e) => [e.answerId, e.comment ?? ""])));

  const [overall, setOverall] = useState(teacherComment ?? "");

  const applyAi = (e: EssayItem) => {
    setScores((s) => ({ ...s, [e.answerId]: String(e.suggestion.score) }));
    if (e.suggestion.comment) setComments((c) => ({ ...c, [e.answerId]: e.suggestion.comment }));
  };
  const applyAllAi = () => essays.filter((e) => e.text).forEach(applyAi);

  return (
    <form onSubmit={submitKeep(run)} className="space-y-4">
      {essays.length > 1 && (
        <button type="button" onClick={applyAllAi} className="btn btn-ghost btn-sm">
          <Wand2 className="h-4 w-4" /> Điền gợi ý AI cho tất cả câu
        </button>
      )}
      {essays.map((e) => (
        <fieldset key={e.answerId} className="glass space-y-3 p-5">
          <legend className="sr-only">Câu {e.n}</legend>
          <p className="text-xs font-semibold text-brand-600">
            Câu {e.n} · Tự luận · tối đa {e.points} điểm
          </p>
          <p className="font-bold text-brand-950">{e.question}</p>
          <div className="whitespace-pre-line rounded-2xl bg-brand-50 p-4 text-brand-950">
            {e.text || <em className="text-brand-900/60">Học sinh bỏ trống câu này (0 điểm).</em>}
          </div>
          {e.rubric && (
            <details className="group rounded-2xl bg-white/70 p-3 text-sm ring-1 ring-brand-100">
              <summary className="flex cursor-pointer list-none items-center gap-1 font-bold text-brand-800">
                <ChevronDown className="h-4 w-4 transition group-open:rotate-180" /> Đáp án gợi ý / hướng dẫn chấm
              </summary>
              <p className="mt-2 whitespace-pre-line text-brand-900">{e.rubric}</p>
            </details>
          )}
          {e.text && (
            <div className="flex flex-wrap items-start gap-3 rounded-2xl bg-gradient-to-r from-brand-50 to-white p-3 text-sm ring-1 ring-brand-100">
              <Bot className="h-5 w-5 shrink-0 text-brand-600" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-brand-800">
                  AI gợi ý: {fmtScore(e.suggestion.score)}/{e.points} điểm
                </p>
                {e.suggestion.comment && <p className="text-brand-900/80">{e.suggestion.comment}</p>}
                <p className="mt-1 text-xs text-brand-900/55">Gợi ý dựa trên mức độ trùng ý với đáp án; thầy cô quyết định điểm cuối cùng.</p>
              </div>
              <button type="button" onClick={() => applyAi(e)} className="btn btn-primary btn-sm">
                Dùng gợi ý
              </button>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
            <div>
              <label htmlFor={`score_${e.answerId}`} className="label">
                Điểm (0–{e.points})
              </label>
              <input
                id={`score_${e.answerId}`}
                name={`score_${e.answerId}`}
                type="number"
                inputMode="decimal"
                min={0}
                max={e.points}
                step={0.25}
                required
                value={scores[e.answerId]}
                onChange={(ev) => setScores((s) => ({ ...s, [e.answerId]: ev.target.value }))}
                className="input"
              />
            </div>
            <div>
              <label htmlFor={`comment_${e.answerId}`} className="label">
                Nhận xét câu này
              </label>
              <textarea
                id={`comment_${e.answerId}`}
                name={`comment_${e.answerId}`}
                rows={2}
                maxLength={2000}
                value={comments[e.answerId]}
                onChange={(ev) => setComments((c) => ({ ...c, [e.answerId]: ev.target.value }))}
                className="input resize-y"
              />
            </div>
          </div>
        </fieldset>
      ))}

      <div className="glass p-5">
        <label htmlFor="teacherComment" className="label">
          Nhận xét chung cho học sinh
        </label>
        <textarea
          id="teacherComment"
          name="teacherComment"
          rows={3}
          maxLength={3000}
          value={overall}
          onChange={(ev) => setOverall(ev.target.value)}
          className="input resize-y"
          placeholder="Em đã tham quan kĩ, nắm được… Lần sau em chú ý…"
        />
      </div>

      <div className="glass sticky bottom-3 z-10 flex flex-wrap items-center gap-3 p-3 pr-24 sm:p-4 sm:pr-28">
        <button className="btn btn-gold btn-shine" disabled={pending}>
          {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />} Lưu điểm
        </button>
        {state?.ok && (
          <span role="status" className="inline-flex items-center gap-1 text-sm font-semibold text-green-700">
            <CheckCircle2 className="h-4 w-4" /> {state.ok}
            {nextHref && (
              <Link href={nextHref} className="ml-2 font-bold text-brand-600 underline">
                Chấm bài tiếp theo →
              </Link>
            )}
          </span>
        )}
        {state?.error && (
          <span role="alert" className="text-sm font-semibold text-red-600">
            {state.error}
          </span>
        )}
      </div>
    </form>
  );
}
