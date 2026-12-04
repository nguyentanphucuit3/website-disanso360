"use client";

import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { enterByName, type FormState } from "@/app/actions/auth";
import { submitKeep } from "@/lib/form-submit";

export type ClassOption = { id: string; label: string };

/** Hai ô "Họ và tên" + "Lớp" (dùng ở trang Đăng nhập và ô Thử thách khám phá) */
export function NameFields({ classes, idPrefix, autoFocus = false }: { classes: ClassOption[]; idPrefix: string; autoFocus?: boolean }) {
  // Xếp hai ô cạnh nhau khi khung đủ rộng (trang Đăng nhập), xếp chồng khi hẹp (cột bên ở trang địa điểm)
  return (
    <div className="@container">
      <div className="grid gap-3 @sm:grid-cols-[1fr_8.5rem]">
        <div className={classes.length ? "" : "@sm:col-span-2"}>
          <label htmlFor={`${idPrefix}-name`} className="label">
            Họ và tên
          </label>
          <input
            id={`${idPrefix}-name`}
            name="fullName"
            autoComplete="name"
            required
            maxLength={60}
            placeholder="Ví dụ: Nguyễn Văn An"
            className="input"
            autoFocus={autoFocus}
          />
        </div>
        {classes.length > 0 && (
          <div>
            <label htmlFor={`${idPrefix}-class`} className="label">
              Lớp
            </label>
            <select id={`${idPrefix}-class`} name="classId" required defaultValue="" className="input">
              <option value="" disabled>
                Chọn lớp
              </option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}

/** Học sinh vào học bằng họ tên + lớp, không cần mật khẩu */
export function NameEntryForm({ classes, next }: { classes: ClassOption[]; next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(enterByName, undefined);
  return (
    <form onSubmit={submitKeep(action)} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <NameFields classes={classes} idPrefix="vao-hoc" autoFocus />
      {state?.error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn btn-gold btn-shine w-full">
        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />} Vào học
      </button>
      <p className="text-xs text-brand-900/65">
        Không cần mật khẩu. Mỗi lần vào, em nhập đúng họ tên và lớp như lần trước để kết quả được cộng dồn cho em.
      </p>
    </form>
  );
}
