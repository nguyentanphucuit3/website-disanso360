import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, Unlock } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/constants";
import { fmtDate } from "@/lib/utils";
import { toggleUser, updateUser } from "@/app/actions/admin";
import { EditUserForm, ResetPasswordButton } from "@/components/admin/UserForms";

export const metadata: Metadata = { title: "Sửa tài khoản" };

export default async function EditAccount({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRole("ADMIN");
  const { id } = await params;
  const [u, classes] = await Promise.all([
    db.user.findUnique({
      where: { id },
      include: {
        class: { select: { name: true } },
        teaching: { include: { class: { select: { name: true } } } },
        _count: { select: { submissions: true, answers: true, events: true } },
      },
    }),
    db.class.findMany({ orderBy: [{ schoolYear: "desc" }, { grade: "asc" }, { name: "asc" }], select: { id: true, name: true, schoolYear: true } }),
  ]);
  if (!u) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/quan-tri/tai-khoan" className="text-sm font-bold text-brand-600 hover:underline">
        ← Danh sách tài khoản
      </Link>
      <header className="glass p-5">
        <h1 className="text-2xl font-extrabold text-brand-800">{u.fullName}</h1>
        <p className="text-sm text-brand-900/70">
          <span className="font-mono">{u.username}</span> · {ROLE_LABEL[u.role]}
          {u.role === "STUDENT" && u.class && ` · Lớp ${u.class.name}`}
          {u.role === "TEACHER" && u.teaching.length > 0 && ` · Phụ trách ${u.teaching.map((t) => t.class.name).join(", ")}`} · Tạo ngày {fmtDate(u.createdAt)} · Đăng nhập
          gần nhất: {u.lastLoginAt ? fmtDate(u.lastLoginAt, true) : "chưa"}
        </p>
        <p className="mt-1 text-xs text-brand-900/60">
          {u._count.submissions} bài nhiệm vụ · {u._count.answers} câu trả lời · {u._count.events} lượt hoạt động
        </p>
        {u.nameOnly && (
          <p className="mt-1 text-xs text-brand-900/60">
            Học sinh vào học bằng họ tên (không có mật khẩu). Đặt lại mật khẩu sẽ chuyển thành tài khoản thường, đăng nhập bằng tên đăng nhập trên.
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-start gap-3">
          {u.role === "STUDENT" && (
            <Link href={`/quan-tri/ket-qua/${u.id}`} className="btn btn-gold btn-sm">
              Xem kết quả học tập
            </Link>
          )}
          <ResetPasswordButton userId={u.id} username={u.username} />
          {u.id !== me.id && (
            <form action={toggleUser.bind(null, u.id)}>
              <button className={u.isActive ? "btn btn-danger btn-sm" : "btn btn-primary btn-sm"}>
                {u.isActive ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />} {u.isActive ? "Khoá tài khoản" : "Mở khoá"}
              </button>
            </form>
          )}
        </div>
      </header>
      <EditUserForm
        user={{ fullName: u.fullName, role: u.role, classId: u.classId }}
        classes={classes.map((c) => ({ id: c.id, name: `${c.name} (${c.schoolYear})` }))}
        action={updateUser.bind(null, u.id)}
      />
    </div>
  );
}
