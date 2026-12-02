"use client";

import { useActionState, useRef, useEffect } from "react";
import { Loader2, Send, CheckCircle2 } from "lucide-react";
import { sendFeedback } from "@/app/actions/feedback";
import type { FormState } from "@/app/actions/auth";
import { FEEDBACK_CATEGORIES } from "@/lib/constants";
import { submitKeep } from "@/lib/form-submit";

export function FeedbackForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(sendFeedback, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} onSubmit={submitKeep(action)} className="space-y-4">
      <fieldset>
        <legend className="label">Loại phản hồi</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(FEEDBACK_CATEGORIES).map(([k, v], i) => (
            <label key={k} className="cursor-pointer">
              <input type="radio" name="category" value={k} defaultChecked={i === 1} className="peer sr-only" />
              <span className="inline-block rounded-full bg-white/80 px-4 py-1.5 text-sm font-semibold text-brand-800 ring-1 ring-brand-200 peer-checked:bg-gradient-to-r peer-checked:from-brand-700 peer-checked:to-brand-500 peer-checked:text-gold-400 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500">
                {v}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="message" className="label">
          Nội dung
        </label>
        <textarea
          id="message"
          name="message"
          rows={6}
          required
          minLength={5}
          maxLength={2000}
          className="input resize-y"
          placeholder="Em thấy website thế nào? Gặp lỗi ở trang nào? Muốn thêm địa điểm nào?"
        />
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {state?.error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200" role="alert">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="flex items-center gap-2 rounded-xl bg-green-50 px-3 py-2 text-sm text-green-800 ring-1 ring-green-200" role="status">
          <CheckCircle2 className="h-4 w-4" /> {state.ok}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn btn-primary btn-shine">
        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />} Gửi phản hồi
      </button>
    </form>
  );
}
