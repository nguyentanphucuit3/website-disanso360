"use client";

import { useActionState, useEffect, useState, startTransition } from "react";
import { Loader2, Send, AlertTriangle } from "lucide-react";
import type { FormState } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

export type QuizQuestion = {
  id: string;
  type: "MCQ" | "ESSAY";
  text: string;
  options: string[];
  points: number;
  levelLabel: string;
};

const LETTERS = ["A", "B", "C", "D", "E", "F"];

/** Bài kiểm tra: tự lưu nháp trên máy, nhắc khi còn câu chưa làm */
export function QuizForm({
  draftKey,
  questions,
  action,
  submitLabel,
}: {
  draftKey: string;
  questions: QuizQuestion[];
  action: (state: FormState, fd: FormData) => Promise<FormState>;
  submitLabel: string;
}) {
  const [state, run, pending] = useActionState<FormState, FormData>(action, undefined);
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(localStorage.getItem(draftKey) ?? "{}") as Record<string, string>;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      if (state?.ok === "done") localStorage.removeItem(draftKey);
      else localStorage.setItem(draftKey, JSON.stringify(answers));
    } catch {
      // bỏ qua khi trình duyệt chặn lưu trữ
    }
  }, [answers, draftKey, state]);

  const done = questions.filter((q) => (answers[q.id] ?? "").trim() !== "").length;
  const set = (id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v }));

  function submit(confirm = false) {
    const fd = new FormData();
    for (const [k, v] of Object.entries(answers)) fd.set(`q_${k}`, v);
    if (confirm) fd.set("confirm", "1");
    startTransition(() => run(fd));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      className="space-y-5"
    >
      <ol className="space-y-4">
        {questions.map((q, n) => (
          <li key={q.id} className="rounded-2xl bg-white/80 p-4 ring-1 ring-white sm:p-5">
            <p className="text-xs font-semibold text-brand-600">
              Câu {n + 1} · {q.type === "ESSAY" ? "Tự luận" : "Trắc nghiệm"} · {q.levelLabel} · {q.points} điểm
            </p>
            <p className="mt-1 font-bold leading-snug text-brand-950">{q.text}</p>
            {q.type === "MCQ" ? (
              <div role="radiogroup" aria-label={`Câu ${n + 1}`} className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.options.map((o, i) => {
                  const checked = answers[q.id] === String(i);
                  return (
                    <label
                      key={i}
                      className={cn(
                        "flex cursor-pointer items-start gap-2 rounded-xl px-3 py-2 text-sm ring-1 transition",
                        checked ? "bg-brand-50 ring-2 ring-brand-500" : "bg-white ring-brand-100 hover:ring-brand-300",
                      )}
                    >
                      <input type="radio" name={`q_${q.id}`} value={i} checked={checked} onChange={() => set(q.id, String(i))} className="sr-only" />
                      <span
                        className={cn(
                          "grid h-6 w-6 shrink-0 place-items-center rounded-lg text-xs font-bold",
                          checked ? "bg-brand-600 text-white" : "bg-brand-100 text-brand-700",
                        )}
                      >
                        {LETTERS[i]}
                      </span>
                      <span className="pt-0.5">{o}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <textarea
                value={answers[q.id] ?? ""}
                onChange={(e) => set(q.id, e.target.value)}
                rows={5}
                maxLength={5000}
                className="input mt-3 resize-y"
                placeholder="Em trình bày câu trả lời ở đây…"
                aria-label={`Trả lời câu ${n + 1}`}
              />
            )}
          </li>
        ))}
      </ol>

      {/* chừa lề phải cho nút robot AI nổi ở góc màn hình */}
      <div className="glass sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 p-3 pr-24 sm:p-4 sm:pr-28">
        <p className="text-sm font-semibold text-brand-800">
          Đã làm {done}/{questions.length} câu
          <span className="ml-2 inline-block h-2 w-28 overflow-hidden rounded-full bg-brand-100 align-middle">
            <span className="block h-full bg-gradient-to-r from-brand-500 to-gold-400" style={{ width: `${(done / Math.max(1, questions.length)) * 100}%` }} />
          </span>
        </p>
        {state?.ok === "confirm" ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-sm font-semibold text-orange-700">
              <AlertTriangle className="h-4 w-4" /> {state.error}
            </span>
            <button type="button" onClick={() => submit(true)} disabled={pending} className="btn btn-gold btn-sm">
              Vẫn nộp bài
            </button>
          </div>
        ) : (
          <button type="submit" disabled={pending} className="btn btn-primary btn-shine">
            {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />} {submitLabel}
          </button>
        )}
      </div>
      {state?.error && state.ok !== "confirm" && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
