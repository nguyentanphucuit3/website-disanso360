import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma, Role } from "@prisma/client";
import { Search } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/constants";
import { cn, fmtDate } from "@/lib/utils";
import { CreateUserForm, ImportUsersForm } from "@/components/admin/UserForms";

export const metadata: Metadata = { title: "Tài khoản" };

const PER = 40;
type SP = { q?: string; "vai-tro"?: string; lop?: string; trang?: string };

export default async function Accounts({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.trang) || 1);
  const role = sp["vai-tro"] && sp["vai-tro"] in ROLE_LABEL ? (sp["vai-tro"] as Role) : undefined;
  const where: Prisma.UserWhereInput = {
    ...(role ? { role } : {}),
    ...(sp.lop ? { classId: sp.lop } : {}),
    ...(sp.q ? { OR: [{ fullName: { contains: sp.q, mode: "insensitive" } }, { username: { contains: sp.q.toLowerCase() } }] } : {}),
  };
  const [classes, total, users] = await Promise.all([
    db.class.findMany({ orderBy: [{ schoolYear: "desc" }, { grade: "asc" }, { name: "asc" }], select: { id: true, name: true, schoolYear: true } }),
    db.user.count({ where }),
    db.user.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { role: "asc" }, { class: { name: "asc" } }, { fullName: "asc" }],
      skip: (page - 1) * PER,
      take: PER,
      include: { class: { select: { name: true } }, teaching: { include: { class: { select: { name: true } } } } },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const link = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/quan-tri/tai-khoan${p.size ? `?${p}` : ""}`;
  };
  const classOpts = classes.map((c) => ({ id: c.id, name: `${c.name} (${c.schoolYear})` }));

  return (
    <div className="space-y-5">
      <h1 className="section-bar text-2xl">Tài khoản</h1>
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <form className="glass flex flex-wrap items-center gap-2 p-3" role="search">
            <label className="relative min-w-52 flex-1">
              <span className="sr-only">Tìm theo tên</span>
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-400" />
              <input name="q" defaultValue={sp.q} placeholder="Tìm họ tên hoặc tên đăng nhập…" className="input pl-9" />
            </label>
            <select name="vai-tro" defaultValue={sp["vai-tro"] ?? ""} aria-label="Vai trò" className="input w-auto">
              <option value="">Mọi vai trò</option>
              {Object.entries(ROLE_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select name="lop" defaultValue={sp.lop ?? ""} aria-label="Lớp" className="input w-auto">
              <option value="">Mọi lớp</option>
              {classOpts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button className="btn btn-primary btn-sm">Lọc</button>
          </form>
          <p className="text-sm text-brand-900/70">{total} tài khoản</p>
          <div className="glass overflow-x-auto p-2">
            <table className="table min-w-[680px]">
              <thead>
                <tr>
                  <th scope="col">Họ và tên</th>
                  <th scope="col">Tên đăng nhập</th>
                  <th scope="col">Vai trò</th>
                  <th scope="col">Lớp</th>
                  <th scope="col">Đăng nhập gần nhất</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className={cn(!u.isActive && "opacity-55")}>
                    <td>
                      <Link href={`/quan-tri/tai-khoan/${u.id}`} className="font-semibold text-brand-800 hover:underline">
                        {u.fullName}
                      </Link>
                      {u.nameOnly && <span className="chip ml-2 bg-brand-50 text-brand-700">Nhập tên</span>}
                      {!u.isActive && <span className="chip ml-2 bg-slate-100 text-slate-600">Đã khoá</span>}
                    </td>
                    <td className="font-mono text-xs">{u.username}</td>
                    <td>{ROLE_LABEL[u.role]}</td>
                    <td>{u.role === "STUDENT" ? (u.class?.name ?? "—") : u.teaching.map((t) => t.class.name).join(", ") || "—"}</td>
                    <td className="text-brand-900/70">{u.lastLoginAt ? fmtDate(u.lastLoginAt, true) : "Chưa đăng nhập"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <nav aria-label="Phân trang" className="flex items-center justify-center gap-2">
              {page > 1 && (
                <Link href={link({ trang: String(page - 1) })} className="btn btn-ghost btn-sm">
                  ← Trước
                </Link>
              )}
              <span className="text-sm font-semibold">
                Trang {page}/{pages}
              </span>
              {page < pages && (
                <Link href={link({ trang: String(page + 1) })} className="btn btn-ghost btn-sm">
                  Sau →
                </Link>
              )}
            </nav>
          )}
        </div>
        <aside className="space-y-5">
          <ImportUsersForm />
          <CreateUserForm classes={classOpts} />
        </aside>
      </div>
    </div>
  );
}
