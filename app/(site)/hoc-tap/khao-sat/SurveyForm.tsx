"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitSurvey } from "@/app/actions/student";
import { SURVEY_QUESTIONS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { submitKeep } from "@/lib/form-submit";

const SCALE = [
  { v: 1, label: "Hoàn toàn không đồng ý", emoji: "😞" },
  { v: 2, label: "Không đồng ý", emoji: "🙁" },
  { v: 3, label: "Bình thường", emoji: "😐" },
  { v: 4, label: "Đồng ý", emoji: "🙂" },
  { v: 5, label: "Hoàn toàn đồng ý", emoji: "🤩" },
];

export function SurveyForm({
  assignmentId,
  initial,
}: {
  assignmentId?: string;
  initial?: { q1: number; q2: number; q3: number; q4: number; q5: number; comment: string | null };
}) {
  const [state, action, pending] = useActionState(submitSurvey, undefined);

  return (
    <form onSubmit={submitKeep(action)} className="space-y-4">
      {assignmentId && <input type="hidden" name="assignmentId" value={assignmentId} />}
      <ol className="space-y-4">
        {SURVEY_QUESTIONS.map((q, i) => {
          const name = `q${i + 1}` as "q1" | "q2" | "q3" | "q4" | "q5";
          return (
            <li key={name} className="glass p-4 sm:p-5">
              <fieldset>
                <legend className="font-bold text-brand-950">
                  {i + 1}. {q}
                </legend>
                <div className="mt-3 grid grid-cols-5 gap-2">
                  {SCALE.map((s) => (
                    <label
                      key={s.v}
                      className="group flex cursor-pointer flex-col items-center gap-1 rounded-2xl bg-white/80 p-2 text-center ring-1 ring-brand-100 transition has-[:checked]:bg-brand-600 has-[:checked]:text-white has-[:checked]:ring-brand-600 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold-400"
                    >
                      <input type="radio" name={name} value={s.v} required defaultChecked={initial?.[name] === s.v} className="sr-only" />
                      <span className="text-2xl" aria-hidden>
                        {s.emoji}
                      </span>
                      <span className="text-[0.7rem] font-semibold leading-tight sm:text-xs">{s.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </li>
          );
        })}
      </ol>
      <div className="glass p-4 sm:p-5">
        <label htmlFor="comment" className="font-bold text-brand-950">
          Em muốn góp ý thêm điều gì? <span className="font-normal text-brand-900/60">(không bắt buộc)</span>
        </label>
        <textarea
          id="comment"
          name="comment"
          rows={4}
          maxLength={2000}
          defaultValue={initial?.comment ?? ""}
          className="mt-2 w-full rounded-2xl border border-brand-100 bg-white/90 p-3 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
          placeholder="Ví dụ: em thích phần ảnh 360° ở bảo tàng, mong có thêm…"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-gold btn-shine" disabled={pending}>
          {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />} {initial ? "Cập nhật khảo sát" : "Gửi khảo sát"}
        </button>
        <p role="status" className={cn("text-sm font-semibold", state?.error ? "text-red-600" : "text-green-700")}>
          {state?.error ??
            (state?.ok && (
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4" /> {state.ok}
              </span>
            ))}
        </p>
      </div>
    </form>
  );
}
