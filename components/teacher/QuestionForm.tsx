"use client";

import { useActionState, useState } from "react";
import { Loader2, Plus, Save, X } from "lucide-react";
import type { FormState } from "@/app/actions/auth";
import { LEVEL_LABEL, SUBJECTS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { submitKeep } from "@/lib/form-submit";

export type QuestionInitial = {
  type: "MCQ" | "ESSAY";
  text: string;
  options: string[];
  answerIndex: number | null;
  explanation: string | null;
  rubric: string | null;
  points: number;
  level: keyof typeof LEVEL_LABEL;
  grade: number | null;
  subject: string | null;
  placeId: string | null;
  source: string | null;
};

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function QuestionForm({
  places,
  initial,
  action,
}: {
  places: { id: string; name: string }[];
  initial?: QuestionInitial;
  action: (s: FormState, fd: FormData) => Promise<FormState>;
}) {
  const [state, run, pending] = useActionState(action, undefined);
  const [type, setType] = useState<"MCQ" | "ESSAY">(initial?.type ?? "MCQ");
  const [count, setCount] = useState(Math.max(4, initial?.options.length ?? 4));

  return (
    <form onSubmit={submitKeep(run)} className="glass space-y-5 p-5 sm:p-6">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="label">Loại câu hỏi</legend>
        {(
          [
            ["MCQ", "Trắc nghiệm (chấm tự động)"],
            ["ESSAY", "Tự luận (giáo viên chấm)"],
          ] as const
        ).map(([k, label]) => (
          <label
            key={k}
            className={cn(
              "cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold ring-1",
              type === k ? "bg-brand-600 text-white ring-brand-600" : "bg-white/80 text-brand-800 ring-brand-100",
            )}
          >
            <input type="radio" name="type" value={k} checked={type === k} onChange={() => setType(k)} className="sr-only" />
            {label}
          </label>
        ))}
      </fieldset>

      <div>
        <label htmlFor="text" className="label">
          Nội dung câu hỏi *
        </label>
        <textarea id="text" name="text" required minLength={8} maxLength={1500} rows={3} defaultValue={initial?.text} className="input resize-y" />
      </div>

      {type === "MCQ" ? (
        <fieldset className="space-y-2">
          <legend className="label">Các phương án – chọn ô tròn ở phương án đúng *</legend>
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name="answerIndex"
                value={i}
                defaultChecked={initial?.answerIndex === i}
                aria-label={`Phương án ${LETTERS[i]} là đáp án đúng`}
                className="h-4 w-4 accent-green-600"
              />
              <span className="w-5 font-bold text-brand-700">{LETTERS[i]}</span>
              <input name={`option_${i}`} defaultValue={initial?.options[i] ?? ""} maxLength={400} className="input py-2" aria-label={`Phương án ${LETTERS[i]}`} />
            </div>
          ))}
          <div className="flex gap-3">
            {count < 6 && (
              <button type="button" onClick={() => setCount((c) => c + 1)} className="text-sm font-bold text-brand-600 hover:underline">
                <Plus className="inline h-4 w-4" /> Thêm phương án
              </button>
            )}
            {count > 2 && (
              <button type="button" onClick={() => setCount((c) => c - 1)} className="text-sm font-bold text-brand-900/60 hover:underline">
                <X className="inline h-4 w-4" /> Bớt phương án cuối
              </button>
            )}
          </div>
        </fieldset>
      ) : (
        <div>
          <label htmlFor="rubric" className="label">
            Đáp án gợi ý / hướng dẫn chấm (mỗi ý một dòng – AI dùng để gợi ý điểm)
          </label>
          <textarea id="rubric" name="rubric" rows={4} maxLength={3000} defaultValue={initial?.rubric ?? ""} className="input resize-y" />
        </div>
      )}

      <div>
        <label htmlFor="explanation" className="label">
          Giải thích (hiện cho học sinh sau khi làm)
        </label>
        <textarea id="explanation" name="explanation" rows={2} maxLength={2000} defaultValue={initial?.explanation ?? ""} className="input resize-y" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="level" className="label">
            Mức độ
          </label>
          <select id="level" name="level" defaultValue={initial?.level ?? "NHAN_BIET"} className="input">
            {Object.entries(LEVEL_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="points" className="label">
            Điểm
          </label>
          <input id="points" name="points" type="number" min={0.25} max={10} step={0.25} defaultValue={initial?.points ?? (type === "ESSAY" ? 2 : 1)} className="input" />
        </div>
        <div>
          <label htmlFor="grade" className="label">
            Lớp
          </label>
          <select id="grade" name="grade" defaultValue={initial?.grade ?? ""} className="input">
            <option value="">Không ghi</option>
            {[6, 7, 8, 9].map((g) => (
              <option key={g} value={g}>
                Lớp {g}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="subject" className="label">
            Môn
          </label>
          <select id="subject" name="subject" defaultValue={initial?.subject ?? "gddp"} className="input">
            {Object.entries(SUBJECTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="placeId" className="label">
            Gắn với địa điểm
          </label>
          <select id="placeId" name="placeId" defaultValue={initial?.placeId ?? ""} className="input">
            <option value="">Không gắn</option>
            {places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="source" className="label">
            Nguồn
          </label>
          <input id="source" name="source" maxLength={200} defaultValue={initial?.source ?? ""} placeholder="GDĐP lớp 8, tr. 12" className="input" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-gold btn-shine" disabled={pending}>
          {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />} Lưu câu hỏi
        </button>
        {state?.error && (
          <p role="alert" className="text-sm font-semibold text-red-600">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
