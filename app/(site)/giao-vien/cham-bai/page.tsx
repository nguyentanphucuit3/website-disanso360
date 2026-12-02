import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Hourglass } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole, teacherClassIds } from "@/lib/auth";
import { cn, fmtDate, fmtScore } from "@/lib/utils";

export const metadata: Metadata = { title: "Chấm bài" };

export default async function GradingQueue({ searchParams }: { searchParams: Promise<{ "nhiem-vu"?: string; xem?: string }> }) {
  const user = await requireRole("TEACHER");
  const { "nhiem-vu": aid, xem } = await searchParams;
  const graded = xem === "da-cham";
  const classIds = await teacherClassIds(user);
  const where = {
    status: graded ? ("GRADED" as const) : ("SUBMITTED" as const),
    assignment: { classId: { in: classIds }, ...(aid ? { id: aid } : {}) },
  };
  const [list, waitingCount] = await Promise.all([
    db.submission.findMany({
      where,
      orderBy: graded ? { gradedAt: "desc" } : { submittedAt: "asc" },
      take: 100,
      include: {
        student: { select: { fullName: true } },
        assignment: { select: { id: true, title: true, class: { select: { name: true } } } },
        _count: { select: { answers: { where: { phase: "POST", score: null } } } },
      },
    }),
    db.submission.count({ where: { status: "SUBMITTED", assignment: { classId: { in: classIds } } } }),
  ]);
  const filterTitle = aid ? list[0]?.assignment.title : null;
  const q = (x: string) => {
    const p = new URLSearchParams({ ...(aid ? { "nhiem-vu": aid } : {}), ...(x ? { xem: x } : {}) });
    return `/giao-vien/cham-bai${p.size ? `?${p}` : ""}`;
  };

  return (
    <div className="space-y-5">
      <h1 className="section-bar text-2xl">Chấm bài tự luận</h1>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={q("")} className={cn("chip px-3 py-1 text-sm", !graded && "bg-brand-600 text-white")}>
          <Hourglass className="h-3.5 w-3.5" /> Chờ chấm ({waitingCount})
        </Link>
        <Link href={q("da-cham")} className={cn("chip px-3 py-1 text-sm", graded && "bg-brand-600 text-white")}>
          <CheckCircle2 className="h-3.5 w-3.5" /> Đã chấm gần đây
        </Link>
        {aid && (
          <Link href={graded ? "/giao-vien/cham-bai?xem=da-cham" : "/giao-vien/cham-bai"} className="text-sm font-semibold text-brand-600 hover:underline">
            {filterTitle ? `Đang lọc: ${filterTitle}` : "Đang lọc theo nhiệm vụ"} · bỏ lọc
          </Link>
        )}
      </div>

      {list.length === 0 ? (
        <p className="glass p-8 text-center text-brand-900/75">{graded ? "Chưa có bài nào được chấm." : "Không còn bài nào chờ chấm. 🎉"}</p>
      ) : (
        <div className="glass overflow-x-auto p-2">
          <table className="table min-w-[680px]">
            <thead>
              <tr>
                <th scope="col">Học sinh</th>
                <th scope="col">Nhiệm vụ</th>
                <th scope="col">Nộp lúc</th>
                <th scope="col">{graded ? "Điểm" : "Câu cần chấm"}</th>
                <th scope="col">
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <th scope="row" className="!bg-transparent font-semibold text-brand-950">
                    {s.student.fullName} <span className="font-normal text-brand-900/60">({s.assignment.class.name})</span>
                  </th>
                  <td>{s.assignment.title}</td>
                  <td className="text-brand-900/70">{fmtDate(s.submittedAt, true)}</td>
                  <td className="font-bold tabular-nums">{graded ? fmtScore(s.postScore) : s._count.answers}</td>
                  <td>
                    <Link href={`/giao-vien/cham-bai/${s.id}`} className="btn btn-primary btn-sm">
                      {graded ? "Xem / sửa" : "Chấm"}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
