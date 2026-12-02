"use client";

import { useState, useTransition } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { changePassword, type FormState } from "@/app/actions/auth";

export function PasswordForm() {
  const [state, setState] = useState<FormState>(undefined);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    start(async () => {
      const r = await changePassword(undefined, fd);
      setState(r);
      if (r?.ok) form.reset(); // chỉ xoá ô nhập khi đổi thành công
    });
  }

  return (
    <form onSubmit={onSubmit} className="glass space-y-4 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-brand-800">
        <KeyRound className="h-5 w-5" /> Đổi mật khẩu
      </h2>
      <div>
        <label htmlFor="current" className="label">
          Mật khẩu hiện tại
        </label>
        <input id="current" name="current" type="password" required autoComplete="current-password" className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="password" className="label">
            Mật khẩu mới (ít nhất 6 kí tự)
          </label>
          <input id="password" name="password" type="password" required minLength={6} maxLength={64} autoComplete="new-password" className="input" />
        </div>
        <div>
          <label htmlFor="confirm" className="label">
            Nhập lại mật khẩu mới
          </label>
          <input id="confirm" name="confirm" type="password" required minLength={6} maxLength={64} autoComplete="new-password" className="input" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} Đổi mật khẩu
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
