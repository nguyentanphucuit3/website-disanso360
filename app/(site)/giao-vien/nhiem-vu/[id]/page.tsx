import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, Lock, Pencil, RotateCcw, Trash2, Unlock } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { getTeacherAssignment } from "@/lib/teacher";
import { LEVEL_LABEL } from "@/lib/constants";
import { avg, cn, fmtDate, fmtScore } from "@/lib/utils";
import { deleteAssignment, resetSubmission, toggleAssignment } from "@/app/actions/teacher";
import { ConfirmButton } from "@/components/site/ConfirmButton";

export const metadata: Metadata = { title: "Chi tiết nhiệm vụ" };

const STATUS = {
  NONE: { label: "Chưa làm", cls: "bg-slate-100 text-slate-600" },
  IN_PROGRESS: { label: "Đang làm", cls: "bg-brand-50 text-brand-700" },
  SUBMITTED: { label: "Chờ chấm", cls: "bg-gold-300/30 text-[#6b4e00]" },
  GRADED: { label: "Đã chấm", cls: "bg-green-50 text-green-700" },
} as const;

export default async function TeacherAssignment({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("TEACHER");
  const { id } = await params;
  const a = await getTeacherAssignment(user, id);
  if (!a) notFound();

  const placeIds = a.places.map((p) => p.placeId);
  const [students, subs, visits] = await Promise.all([
    db.user.findMany({ where: { classId: a.classId, role: "STUDENT", isActive: true }, orderBy: { fullName: "asc" }, select: { id: true, fullName: true, username: true } }),
    db.submission.findMany({ where: { assignmentId: a.id } }),
    placeIds.length
      ? db.activityEvent.findMany({
          where: { type: "PLACE_VIEW", placeId: { in: placeIds }, user: { classId: a.classId }, createdAt: { gte: a.createdAt } },
          select: { userId: true, placeId: true },
          distinct: ["userId", "placeId"],
        })
      : [],
  ]);
  const subOf = new Map(subs.map((s) => [s.studentId, s]));
  const visitedOf = (uid: string) => visits.filter((v) => v.userId === uid).length;
  const pre = a.questions.filter((q) => q.phase === "PRE");
  const post = a.questions.filter((q) => q.phase === "POST");
  const graded = subs.filter((s) => s.status === "GRADED");

  return (
    <div className="space-y-6">
      <Link href="/giao-vien/nhiem-vu" className="text-sm font-bold text-brand-600 hover:underline">
        ← Danh sách nhiệm vụ
      </Link>

      <header className="glass p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">{a.title}</h1>
            <p className="mt-1 text-sm text-brand-900/70">
              Lớp {a.class.name} · Tạo bởi {a.teacher.fullName} · {fmtDate(a.createdAt)}
              {a.dueAt && (
                <>
                  {" "}
                  · <CalendarClock className="inline h-4 w-4" /> Hạn {fmtDate(a.dueAt, true)}
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/giao-vien/nhiem-vu/${a.id}/sua`} className="btn btn-primary btn-sm">
              <Pencil className="h-4 w-4" /> Sửa
            </Link>
            <form action={toggleAssignment.bind(null, a.id)}>
              <button className="btn btn-ghost btn-sm">
                {a.isOpen ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />} {a.isOpen ? "Đóng nhiệm vụ" : "Mở lại"}
              </button>
            </form>
            <form action={deleteAssignment.bind(null, a.id)}>
              <ConfirmButton message={`Xoá nhiệm vụ "${a.title}" cùng toàn bộ bài làm của học sinh? Không thể hoàn tác.`} className="btn btn-danger btn-sm">
                <Trash2 className="h-4 w-4" /> Xoá
              </ConfirmButton>
            </form>
          </div>
        </div>
        {a.description && <p className="mt-3 whitespace-pre-line text-brand-950">{a.description}</p>}
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Đã nộp", `${subs.filter((s) => s.submittedAt).length}/${students.length}`],
            ["Điểm đầu vào TB", pre.length ? fmtScore(avg(subs.map((s) => s.preScore))) : "—"],
            ["Điểm sau TB", fmtScore(avg(graded.map((s) => s.postScore)))],
            ["Trạng thái", a.isOpen ? "Đang mở" : "Đã đóng"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-brand-50 p-3">
              <dt className="text-xs font-semibold text-brand-900/70">{k}</dt>
              <dd className="text-xl font-extrabold text-brand-800">{v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section aria-labelledby="hoc-sinh" className="glass overflow-x-auto p-2">
        <h2 id="hoc-sinh" className="px-3 pb-2 pt-3 text-lg font-extrabold text-brand-800">
          Học sinh lớp {a.class.name}
        </h2>
        {students.length === 0 ? (
          <p className="p-4 text-sm text-brand-900/70">Lớp chưa có học sinh.</p>
        ) : (
          <table className="table min-w-[760px]">
            <thead>
              <tr>
                <th scope="col">Học sinh</th>
                <th scope="col">Trạng thái</th>
                {pre.length > 0 && <th scope="col">Đầu vào</th>}
                <th scope="col">Bài sau</th>
                {placeIds.length > 0 && <th scope="col">Đã tham quan</th>}
                <th scope="col">Nộp lúc</th>
                <th scope="col">
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => {
                const sub = subOf.get(s.id);
                const st = STATUS[sub?.status ?? "NONE"];
                return (
                  <tr key={s.id}>
                    <th scope="row" className="!bg-transparent font-semibold text-brand-950">
                      {s.fullName}
                      <span className="block text-xs font-normal text-brand-900/55">{s.username}</span>
                    </th>
                    <td>
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", st.cls)}>{st.label}</span>
                    </td>
                    {pre.length > 0 && <td className="tabular-nums">{fmtScore(sub?.preScore)}</td>}
                    <td className="font-bold tabular-nums">{fmtScore(sub?.postScore)}</td>
                    {placeIds.length > 0 && (
                      <td className="tabular-nums">
                        {visitedOf(s.id)}/{placeIds.length}
                      </td>
                    )}
                    <td className="text-brand-900/70">{fmtDate(sub?.submittedAt, true)}</td>
                    <td>
                      <div className="flex items-center gap-3">
                        {sub?.submittedAt && (
                          <Link href={`/giao-vien/cham-bai/${sub.id}`} className="font-bold text-brand-600 hover:underline">
                            {sub.status === "GRADED" ? "Xem bài" : "Chấm bài"}
                          </Link>
                        )}
                        {sub && (
                          <form action={resetSubmission.bind(null, sub.id)}>
                            <ConfirmButton
                              message={`Xoá bài làm của ${s.fullName} để em làm lại từ đầu?`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-900/60 hover:text-red-600"
                            >
                              <RotateCcw className="h-3.5 w-3.5" /> Cho làm lại
                            </ConfirmButton>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <section aria-labelledby="noi-dung" className="grid gap-4 lg:grid-cols-2">
        <h2 id="noi-dung" className="sr-only">
          Nội dung nhiệm vụ
        </h2>
        <div className="glass p-5">
          <h3 className="mb-2 font-extrabold text-brand-800">Địa điểm tham quan</h3>
          {a.places.length ? (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {a.places.map((p) => (
                <li key={p.placeId}>
                  <Link href={`/kham-pha/${p.place.slug}`} className="text-brand-700 hover:underline">
                    {p.place.name}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-brand-900/70">Không gắn địa điểm.</p>
          )}
        </div>
        {[
          ["Câu hỏi đầu vào", pre],
          ["Câu hỏi sau trải nghiệm", post],
        ].map(([title, list]) => (
          <div key={title as string} className="glass p-5">
            <h3 className="mb-2 font-extrabold text-brand-800">
              {title as string} ({(list as typeof pre).length})
            </h3>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm">
              {(list as typeof pre).map((q) => (
                <li key={q.questionId}>
                  {q.question.text}{" "}
                  <span className="text-xs text-brand-900/60">
                    ({q.question.type === "ESSAY" ? "Tự luận" : "TN"} · {LEVEL_LABEL[q.question.level]} · {q.question.points}đ)
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
    </div>
  );
}
