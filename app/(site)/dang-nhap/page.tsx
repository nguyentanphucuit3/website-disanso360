import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GraduationCap, School, ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/constants";
import { LogoMark } from "@/components/site/Logo";
import { StaticNotice } from "@/components/site/StaticNotice";
import { staticMode } from "@/lib/static-data";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Đăng nhập",
  robots: { index: false },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ next }, session] = await Promise.all([searchParams, getSession()]);
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;
  if (session) redirect(safeNext ?? ROLE_HOME[session.role]);

  return (
    <div className="mx-auto grid max-w-5xl items-stretch gap-6 py-4 md:grid-cols-2">
      <section className="glass-blue flex flex-col justify-between p-7 sm:p-9">
        <div className="relative">
          <LogoMark uid="login" className="h-14" />
          <h1 className="mt-4 text-3xl font-extrabold">
            Chào mừng em đến với <span className="text-gold">EduHeritage AI 360°</span>
          </h1>
          <p className="mt-3 text-white/90">Đăng nhập để nhận nhiệm vụ của thầy cô, làm bài, lưu kết quả và theo dõi tiến bộ của mình.</p>
        </div>
        <ul className="relative mt-8 space-y-3 text-sm">
          <li className="flex items-center gap-3">
            <GraduationCap className="h-5 w-5 text-gold-400" /> Học sinh: làm nhiệm vụ, thử thách, khảo sát
          </li>
          <li className="flex items-center gap-3">
            <School className="h-5 w-5 text-gold-400" /> Giáo viên: giao bài, chấm điểm, thống kê lớp
          </li>
          <li className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-gold-400" /> Quản trị: tài khoản, địa điểm, câu hỏi, tư liệu
          </li>
        </ul>
      </section>
      <section className="glass p-7 sm:p-9">
        <h2 className="text-2xl font-extrabold text-brand-800">Đăng nhập</h2>
        <p className="mb-6 mt-1 text-sm text-brand-900/70">Tài khoản do thầy cô hoặc quản trị viên cấp.</p>
        {staticMode() ? <StaticNotice /> : <LoginForm next={safeNext} />}
        <p className="mt-6 text-xs text-brand-900/60">
          Quên mật khẩu? Em hãy báo thầy cô chủ nhiệm hoặc quản trị viên để được đặt lại.
        </p>
      </section>
    </div>
  );
}
