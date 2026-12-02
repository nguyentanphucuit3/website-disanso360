"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import type { FormState } from "@/app/actions/auth";
import { submitKeep } from "@/lib/form-submit";

/** Biểu mẫu gọn cho server action trả về FormState: giữ nguyên dữ liệu khi báo lỗi */
export function ActionForm({
  action,
  submitLabel,
  className,
  buttonClassName = "btn btn-primary",
  children,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  submitLabel: React.ReactNode;
  className?: string;
  buttonClassName?: string;
  children: React.ReactNode;
}) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form onSubmit={submitKeep(run)} className={className}>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button className={buttonClassName} disabled={pending}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} {submitLabel}
        </button>
        {state?.error && (
          <p role="alert" className="text-sm font-semibold text-red-600">
            {state.error}
          </p>
        )}
        {state?.ok && (
          <p role="status" className="text-sm font-semibold text-green-700">
            {state.ok}
          </p>
        )}
      </div>
    </form>
  );
}
