import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, ClipboardList, FilePlus2, PenLine, Users } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole, teacherClassIds } from "@/lib/auth";
import { fmtDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Khu giáo viên" };

export default async function TeacherHome() {
  const user = await requireRole("TEACHER");
  const classIds = await teacherClassIds(user);
  const [classes, waiting, recent] = await Promise.all([
    db.class.findMany({
      where: { id: { in: classIds } },
      orderBy: [{ grade: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { students: { where: { role: "STUDENT", isActive: true } }, assignments: true } },
        assignments: { where: { isOpen: true }, select: { id: true } },
      },
    }),
    db.submission.count({ where: { status: "SUBMITTED", assignment: { classId: { in: classIds } } } }),
    db.submission.findMany({
      where: { submittedAt: { not: null }, assignment: { classId: { in: classIds } } },
      orderBy: { submittedAt: "desc" },
      take: 6,
      include: { student: { select: { fullName: true } }, assignment: { select: { title: true, class: { select: { name: true } } } } },
    }),
  ]);

  return (
    <div className="space-y-8">
      <section className="glass-blue px-5 py-7 sm:px-8">
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-white/80">Khu giáo viên</p>
            <h1 className="mt-1 text-3xl font-extrabold">
              Chào thầy cô <span className="text-gold">{user.fullName}</span>!
            </h1>
            <p className="mt-2 max-w-2xl text-white/90">
              Giao nhiệm vụ tham quan 360°, chấm bài tự luận với gợi ý của AI và theo dõi sự tiến bộ của từng lớp.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/giao-vien/nhiem-vu/moi" className="btn btn-gold btn-shine">
              <FilePlus2 className="h-5 w-5" /> Giao nhiệm vụ mới
            </Link>
            <Link href="/giao-vien/cham-bai" className="btn btn-ghost">
              <PenLine className="h-5 w-5" /> Chấm bài
              {waiting > 0 && (
                <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white" aria-label={`${waiting} bài chờ chấm`}>
                  {waiting}
                </span>
              )}
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="lop" className="space-y-4">
        <h2 id="lop" className="section-bar text-xl sm:text-2xl">
          Lớp thầy cô phụ trách
        </h2>
        {classes.length === 0 ? (
          <p className="glass p-6 text-center text-brand-900/75">Thầy cô chưa được phân công lớp nào. Hãy liên hệ quản trị viên.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {classes.map((c) => (
              <li key={c.id} className="glass flex flex-col gap-3 p-5">
                <div>
                  <p className="text-2xl font-extrabold text-brand-800">Lớp {c.name}</p>
                  <p className="text-xs text-brand-900/65">Năm học {c.schoolYear}</p>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-xl bg-brand-50 p-2">
                    <dt className="flex items-center gap-1 text-xs text-brand-900/70">
                      <Users className="h-3.5 w-3.5" /> Học sinh
                    </dt>
                    <dd className="text-lg font-extrabold text-brand-800">{c._count.students}</dd>
                  </div>
                  <div className="rounded-xl bg-brand-50 p-2">
                    <dt className="flex items-center gap-1 text-xs text-brand-900/70">
                      <ClipboardList className="h-3.5 w-3.5" /> Nhiệm vụ mở
                    </dt>
                    <dd className="text-lg font-extrabold text-brand-800">
                      {c.assignments.length}/{c._count.assignments}
                    </dd>
                  </div>
                </dl>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Link href={`/giao-vien/thong-ke?lop=${c.id}`} className="btn btn-primary btn-sm">
                    <BarChart3 className="h-4 w-4" /> Thống kê
                  </Link>
                  <Link href={`/giao-vien/nhiem-vu?lop=${c.id}`} className="btn btn-ghost btn-sm">
                    Nhiệm vụ
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="moi-nop" className="glass p-5 sm:p-6">
        <h2 id="moi-nop" className="mb-3 text-lg font-extrabold text-brand-800">
          Bài nộp gần đây
        </h2>
        {recent.length === 0 ? (
          <p className="text-sm text-brand-900/70">Chưa có học sinh nào nộp bài.</p>
        ) : (
          <ul className="divide-y divide-brand-100">
            {recent.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span>
                  <strong className="text-brand-900">{s.student.fullName}</strong> ({s.assignment.class.name}) · {s.assignment.title}
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-brand-900/60">{fmtDate(s.submittedAt, true)}</span>
                  <Link href={`/giao-vien/cham-bai/${s.id}`} className="font-bold text-brand-600 hover:underline">
                    {s.status === "GRADED" ? "Xem / sửa điểm" : "Chấm bài"}
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
