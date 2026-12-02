"use client";

import { useActionState, useState, useTransition } from "react";
import { CheckCircle2, Download, FileSpreadsheet, KeyRound, Loader2, Save, Upload, UserPlus } from "lucide-react";
import type { FormState } from "@/app/actions/auth";
import { createUser, importUsers, resetPassword, type ImportState } from "@/app/actions/admin";
import { ROLE_LABEL } from "@/lib/constants";
import { submitKeep } from "@/lib/form-submit";
import { cn, vnDateStamp } from "@/lib/utils";

type ClassOpt = { id: string; name: string };

function RoleClassFields({ classes, role, setRole, classId }: { classes: ClassOpt[]; role: string; setRole: (r: string) => void; classId?: string | null }) {
  return (
    <>
      <div>
        <label htmlFor="role" className="label">
          Vai trò
        </label>
        <select id="role" name="role" value={role} onChange={(e) => setRole(e.target.value)} className="input">
          {Object.entries(ROLE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      {role !== "ADMIN" && (
        <div>
          <label htmlFor="classId" className="label">
            {role === "TEACHER" ? "Phụ trách lớp (thêm lớp khác ở trang Trường & lớp)" : "Lớp"}
          </label>
          <select id="classId" name="classId" defaultValue={classId ?? ""} className="input">
            <option value="">— Chưa xếp lớp —</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}

export function CreateUserForm({ classes }: { classes: ClassOpt[] }) {
  const [state, run, pending] = useActionState<FormState, FormData>(createUser, undefined);
  const [role, setRole] = useState("STUDENT");
  return (
    <form onSubmit={submitKeep(run)} className="glass space-y-3 p-5">
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-brand-800">
        <UserPlus className="h-5 w-5" /> Thêm một tài khoản
      </h2>
      <div>
        <label htmlFor="fullName" className="label">
          Họ và tên
        </label>
        <input id="fullName" name="fullName" required maxLength={80} className="input" />
      </div>
      <div>
        <label htmlFor="username" className="label">
          Tên đăng nhập
        </label>
        <input id="username" name="username" required pattern="[a-zA-Z0-9._\-]{3,32}" autoComplete="off" className="input" placeholder="vd: an.nguyen" />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Mật khẩu (để trống: tự tạo ngẫu nhiên)
        </label>
        <input id="password" name="password" type="text" minLength={6} maxLength={64} autoComplete="new-password" className="input" />
      </div>
      <RoleClassFields classes={classes} role={role} setRole={setRole} />
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Tạo tài khoản
      </button>
      {state?.error && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="rounded-xl bg-green-50 p-2 text-sm font-semibold text-green-800">
          {state.ok}
        </p>
      )}
    </form>
  );
}

const STATUS_LABEL = { "tao-moi": "Đã tạo", "bo-qua": "Bỏ qua", loi: "Lỗi" } as const;

export function ImportUsersForm() {
  const [state, run, pending] = useActionState<ImportState, FormData>(importUsers, undefined);
  const created = state?.rows?.filter((r) => r.status === "tao-moi") ?? [];

  function downloadCsv() {
    const lines = [["Họ và tên", "Tên đăng nhập", "Mật khẩu", "Vai trò", "Lớp"], ...created.map((r) => [r.fullName, r.username, r.password ?? "", ROLE_LABEL[r.role as keyof typeof ROLE_LABEL], r.className ?? ""])];
    const csv = "﻿" + lines.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `tai-khoan-moi-${vnDateStamp()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="glass space-y-3 p-5">
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-brand-800">
        <FileSpreadsheet className="h-5 w-5" /> Nhập nhiều tài khoản từ Excel
      </h2>
      <p className="text-sm text-brand-900/75">
        Cột: <strong>Họ và tên</strong>, Tên đăng nhập, Mật khẩu, Vai trò, Lớp. Để trống tên đăng nhập/mật khẩu thì hệ thống tự tạo; lớp chưa có sẽ được tạo mới.
      </p>
      <a href="/api/export/mau-tai-khoan" className="btn btn-ghost btn-sm">
        <Download className="h-4 w-4" /> Tải tệp mẫu
      </a>
      <form onSubmit={submitKeep(run)} className="space-y-2">
        <label htmlFor="file" className="label">
          Chọn tệp .xlsx
        </label>
        <input
          id="file"
          name="file"
          type="file"
          required
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-brand-600 file:px-4 file:py-2 file:font-semibold file:text-white"
        />
        <button className="btn btn-gold w-full" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Nhập tài khoản
        </button>
      </form>
      {state?.error && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {state.error}
        </p>
      )}
      {state?.rows && (
        <div className="space-y-2">
          <p role="status" className="flex items-center gap-1 text-sm font-semibold text-green-800">
            <CheckCircle2 className="h-4 w-4" /> Đã tạo {created.length}/{state.rows.length} tài khoản.
          </p>
          {created.length > 0 && (
            <>
              <p className="rounded-xl bg-gold-300/30 p-2 text-xs font-semibold text-[#6b4e00]">
                Mật khẩu chỉ hiện một lần. Hãy tải danh sách về để phát cho học sinh, sau đó cất giữ cẩn thận.
              </p>
              <button type="button" onClick={downloadCsv} className="btn btn-primary btn-sm">
                <Download className="h-4 w-4" /> Tải danh sách tài khoản mới (.csv)
              </button>
            </>
          )}
          <div className="max-h-80 overflow-auto rounded-xl ring-1 ring-brand-100">
            <table className="table text-xs">
              <thead>
                <tr>
                  <th scope="col">Dòng</th>
                  <th scope="col">Họ tên</th>
                  <th scope="col">Tên đăng nhập</th>
                  <th scope="col">Mật khẩu</th>
                  <th scope="col">Kết quả</th>
                </tr>
              </thead>
              <tbody>
                {state.rows.map((r) => (
                  <tr key={r.row}>
                    <td>{r.row}</td>
                    <td>{r.fullName}</td>
                    <td className="font-mono">{r.username}</td>
                    <td className="font-mono">{r.password ?? ""}</td>
                    <td className={cn("font-semibold", r.status === "tao-moi" ? "text-green-700" : r.status === "loi" ? "text-red-600" : "text-orange-700")}>
                      {STATUS_LABEL[r.status]}
                      {r.note && <span className="block font-normal">{r.note}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function EditUserForm({
  user,
  classes,
  action,
}: {
  user: { fullName: string; role: string; classId: string | null };
  classes: ClassOpt[];
  action: (s: FormState, fd: FormData) => Promise<FormState>;
}) {
  const [state, run, pending] = useActionState(action, undefined);
  const [role, setRole] = useState(user.role);
  return (
    <form onSubmit={submitKeep(run)} className="glass space-y-3 p-5">
      <h2 className="text-lg font-extrabold text-brand-800">Thông tin tài khoản</h2>
      <div>
        <label htmlFor="fullName" className="label">
          Họ và tên
        </label>
        <input id="fullName" name="fullName" required maxLength={80} defaultValue={user.fullName} className="input" />
      </div>
      <RoleClassFields classes={classes} role={role} setRole={setRole} classId={user.classId} />
      <button className="btn btn-primary" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Lưu
      </button>
      {state?.error && <p className="text-sm font-semibold text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-sm font-semibold text-green-700">{state.ok}</p>}
    </form>
  );
}

export function ResetPasswordButton({ userId, username }: { userId: string; username: string }) {
  const [pending, start] = useTransition();
  const [pw, setPw] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        disabled={pending}
        onClick={() => {
          if (!window.confirm(`Đặt lại mật khẩu cho ${username}? Mật khẩu cũ sẽ không dùng được nữa.`)) return;
          start(async () => setPw((await resetPassword(userId)).password));
        }}
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} Đặt lại mật khẩu
      </button>
      {pw && (
        <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-900">
          Mật khẩu mới của <strong>{username}</strong>: <code className="rounded bg-white px-2 py-0.5 text-base font-bold">{pw}</code>
          <span className="block text-xs">Mật khẩu chỉ hiện một lần – hãy ghi lại và báo cho người dùng.</span>
        </p>
      )}
    </div>
  );
}
