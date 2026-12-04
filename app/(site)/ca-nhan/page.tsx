import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRound } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/constants";
import { fmtDate } from "@/lib/utils";
import { PasswordForm } from "./PasswordForm";

export const metadata: Metadata = { title: "Tài khoản của tôi", robots: { index: false } };

export default async function MyAccount() {
  const me = await getCurrentUser();
  if (!me) redirect("/dang-nhap?next=/ca-nhan");
  const u = await db.user.findUniqueOrThrow({
    where: { id: me.id },
    select: { fullName: true, username: true, role: true, nameOnly: true, createdAt: true, class: { select: { name: true, schoolYear: true } }, teaching: { select: { class: { select: { name: true } } } } },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="glass flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-heritage text-white shadow-lg">
          <UserRound className="h-7 w-7" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold text-brand-800">{u.fullName}</h1>
          <p className="text-sm text-brand-900/75">
            {u.nameOnly ? "Vào học bằng họ tên" : <span className="font-mono">{u.username}</span>} · {ROLE_LABEL[u.role]}
            {u.class && ` · Lớp ${u.class.name} (${u.class.schoolYear})`}
            {u.role === "TEACHER" && u.teaching.length > 0 && ` · Phụ trách ${u.teaching.map((t) => t.class.name).join(", ")}`} · Tham gia từ {fmtDate(u.createdAt)}
          </p>
        </div>
        <Link href={ROLE_HOME[u.role]} className="btn btn-gold btn-sm">
          Về khu {u.role === "STUDENT" ? "học tập" : u.role === "TEACHER" ? "giáo viên" : "quản trị"}
        </Link>
      </section>
      {u.nameOnly ? (
        <p className="glass p-5 text-sm text-brand-900/80">
          Em vào học bằng họ tên nên không cần mật khẩu. Lần sau, em nhập đúng họ tên và lớp như lần này để kết quả được cộng dồn. Viết sai
          tên thì báo thầy cô sửa giúp nhé.
        </p>
      ) : (
        <>
          <PasswordForm />
          <p className="text-sm text-brand-900/70">Quên mật khẩu? Hãy báo thầy cô chủ nhiệm hoặc quản trị viên để được đặt lại.</p>
        </>
      )}
    </div>
  );
}
