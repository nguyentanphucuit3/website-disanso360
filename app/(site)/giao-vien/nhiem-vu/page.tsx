import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, FilePlus2, Lock, Unlock } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole, teacherClassIds } from "@/lib/auth";
import { cn, fmtDate } from "@/lib/utils";
import { toggleAssignment } from "@/app/actions/teacher";

export const metadata: Metadata = { title: "Nhiệm vụ học tập" };

export default async function AssignmentList({ searchParams }: { searchParams: Promise<{ lop?: string }> }) {
  const user = await requireRole("TEACHER");
  const { lop } = await searchParams;
  const classIds = await teacherClassIds(user);
  const classes = await db.class.findMany({ where: { id: { in: classIds } }, orderBy: [{ grade: "asc" }, { name: "asc" }], select: { id: true, name: true } });
  const filter = lop && classIds.includes(lop) ? [lop] : classIds;
  const list = await db.assignment.findMany({
    where: { classId: { in: filter } },
    orderBy: [{ isOpen: "desc" }, { createdAt: "desc" }],
    include: {
      class: { select: { name: true, _count: { select: { students: { where: { role: "STUDENT", isActive: true } } } } } },
      places: { include: { place: { select: { name: true } } }, orderBy: { order: "asc" } },
      submissions: { select: { status: true } },
      _count: { select: { questions: true } },
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-bar text-2xl">Nhiệm vụ học tập</h1>
        <Link href="/giao-vien/nhiem-vu/moi" className="btn btn-gold btn-shine">
          <FilePlus2 className="h-5 w-5" /> Giao nhiệm vụ mới
        </Link>
      </div>

      <nav aria-label="Lọc theo lớp" className="flex flex-wrap gap-2">
        <Link href="/giao-vien/nhiem-vu" className={cn("chip px-3 py-1 text-sm", !lop && "bg-brand-600 text-white")}>
          Tất cả lớp
        </Link>
        {classes.map((c) => (
          <Link key={c.id} href={`/giao-vien/nhiem-vu?lop=${c.id}`} className={cn("chip px-3 py-1 text-sm", lop === c.id && "bg-brand-600 text-white")}>
            Lớp {c.name}
          </Link>
        ))}
      </nav>

      {list.length === 0 ? (
        <div className="glass p-8 text-center text-brand-900/75">
          Chưa có nhiệm vụ nào.{" "}
          <Link href="/giao-vien/nhiem-vu/moi" className="font-bold text-brand-600 underline">
            Giao nhiệm vụ đầu tiên
          </Link>
        </div>
      ) : (
        <div className="glass overflow-x-auto p-2">
          <table className="table min-w-[820px]">
            <thead>
              <tr>
                <th scope="col">Nhiệm vụ</th>
                <th scope="col">Lớp</th>
                <th scope="col">Hạn nộp</th>
                <th scope="col">Đã nộp</th>
                <th scope="col">Chờ chấm</th>
                <th scope="col">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {list.map((a) => {
                const submitted = a.submissions.filter((s) => s.status !== "IN_PROGRESS").length;
                const waiting = a.submissions.filter((s) => s.status === "SUBMITTED").length;
                return (
                  <tr key={a.id}>
                    <td>
                      <Link href={`/giao-vien/nhiem-vu/${a.id}`} className="font-bold text-brand-800 hover:underline">
                        {a.title}
                      </Link>
                      <p className="text-xs text-brand-900/65">
                        {a.places.map((p) => p.place.name).join(" · ") || "Không gắn địa điểm"} · {a._count.questions} câu hỏi
                      </p>
                    </td>
                    <td className="font-semibold">{a.class.name}</td>
                    <td className={cn(a.dueAt && a.dueAt < new Date() && a.isOpen && "font-semibold text-red-600")}>
                      {a.dueAt ? (
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-4 w-4" /> {fmtDate(a.dueAt, true)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="tabular-nums">
                      {submitted}/{a.class._count.students}
                    </td>
                    <td>
                      {waiting > 0 ? (
                        <Link href={`/giao-vien/cham-bai?nhiem-vu=${a.id}`} className="font-bold text-orange-600 hover:underline">
                          {waiting} bài
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      <form action={toggleAssignment.bind(null, a.id)}>
                        <button
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ring-1 transition hover:shadow",
                            a.isOpen ? "bg-green-50 text-green-700 ring-green-200" : "bg-slate-100 text-slate-600 ring-slate-200",
                          )}
                          title={a.isOpen ? "Bấm để đóng nhiệm vụ" : "Bấm để mở lại"}
                        >
                          {a.isOpen ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                          {a.isOpen ? "Đang mở" : "Đã đóng"}
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
