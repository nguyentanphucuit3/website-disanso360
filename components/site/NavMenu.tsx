"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogIn, LogOut, Menu, X, UserRound } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

type Props = { session: { role: "STUDENT" | "TEACHER" | "ADMIN"; fullName: string } | null };

export function NavMenu({ session }: Props) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/", label: "Trang chủ" },
    { href: "/kham-pha", label: "Khám phá 360°" },
    { href: "/hoc-tap", label: "Học tập" },
    { href: "/tro-ly-ai", label: "Trợ lý AI" },
    ...(session?.role === "STUDENT" ? [{ href: "/hoc-tap/ket-qua", label: "Kết quả" }] : []),
    ...(session?.role === "TEACHER" ? [{ href: "/giao-vien", label: "Giáo viên" }] : []),
    ...(session?.role === "ADMIN" ? [{ href: "/quan-tri", label: "Quản trị" }] : []),
    { href: "/gioi-thieu", label: "Giới thiệu" },
  ];
  // Chỉ mục khớp dài nhất được tô sáng (/hoc-tap/ket-qua không làm sáng cả "Học tập")
  const matches = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
  const best = links.filter((l) => matches(l.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const isActive = (href: string) => href === best;

  const items = (
    <>
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          onClick={() => setOpen(false)}
          className={cn(
            "whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm font-semibold transition xl:px-3 xl:text-[0.95rem] 2xl:px-3.5",
            isActive(l.href) ? "bg-white/20 text-gold-400 shadow-inner" : "text-white hover:bg-white/15",
          )}
        >
          {l.label}
        </Link>
      ))}
    </>
  );

  return (
    <>
      <nav className="hidden items-center gap-1 rounded-full bg-white/10 px-2 py-1 ring-1 ring-white/25 xl:flex" aria-label="Điều hướng chính">
        {items}
      </nav>
      <div className="hidden items-center gap-2 xl:flex">
        {session ? (
          <>
            <Link href="/ca-nhan" title="Tài khoản của tôi, đổi mật khẩu" className="flex max-w-28 items-center gap-1.5 truncate whitespace-nowrap rounded-full px-2 py-1 text-sm font-semibold text-white/95 hover:bg-white/15 2xl:max-w-40">
              <UserRound className="h-4 w-4 shrink-0" /> <span className="truncate">{session.fullName}</span>
            </Link>
            <form action={logout}>
              <button className="btn btn-ghost btn-sm" type="submit">
                <LogOut className="h-4 w-4" /> Đăng xuất
              </button>
            </form>
          </>
        ) : (
          <Link href="/dang-nhap" className="btn btn-gold btn-sm btn-shine">
            <LogIn className="h-4 w-4" /> Đăng nhập
          </Link>
        )}
      </div>
      <button
        className="rounded-xl p-2 text-white ring-1 ring-white/30 xl:hidden"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Đóng menu" : "Mở menu"}
        aria-expanded={open}
      >
        {open ? <X /> : <Menu />}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-3 xl:hidden">
          <div className="glass-blue flex flex-col gap-1 p-3">
            {items}
            <div className="mt-2 border-t border-white/20 pt-2">
              {session ? (
                <form action={logout} className="flex items-center justify-between gap-2">
                  <Link href="/ca-nhan" onClick={() => setOpen(false)} className="flex items-center gap-1.5 text-sm font-semibold hover:underline">
                    <UserRound className="h-4 w-4" /> {session.fullName}
                  </Link>
                  <button className="btn btn-ghost btn-sm" type="submit">
                    <LogOut className="h-4 w-4" /> Đăng xuất
                  </button>
                </form>
              ) : (
                <Link href="/dang-nhap" onClick={() => setOpen(false)} className="btn btn-gold btn-sm w-full">
                  <LogIn className="h-4 w-4" /> Đăng nhập
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
