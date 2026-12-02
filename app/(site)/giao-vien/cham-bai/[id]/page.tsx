import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bot, CheckCircle2, Clock, MapPinned, XCircle } from "lucide-react";
import { db } from "@/lib/db";
import { canAccessClass, requireRole } from "@/lib/auth";
import { suggestEssayGrade } from "@/lib/ai";
import { cn, fmtDate, fmtDuration, fmtScore } from "@/lib/utils";
import { gradeSubmission } from "@/app/actions/teacher";
import { GradeForm, type EssayItem } from "./GradeForm";

export const metadata: Metadata = { title: "Chấm bài" };

export default async function GradePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("TEACHER");
  const { id } = await params;
  const sub = await db.submission.findUnique({
    where: { id },
    include: {
      student: { select: { id: true, fullName: true, username: true } },
      gradedBy: { select: { fullName: true } },
      assignment: {
        select: {
          id: true,
          title: true,
          classId: true,
          class: { select: { name: true } },
          places: { select: { placeId: true } },
          questions: { where: { phase: "POST" }, orderBy: { order: "asc" }, select: { questionId: true } },
        },
      },
      answers: {
        where: { phase: "POST" },
        include: { question: { select: { type: true, text: true, options: true, answerIndex: true, rubric: true, points: true } } },
      },
    },
  });
  if (!sub || !(await canAccessClass(user, sub.assignment.classId))) notFound();
  if (!sub.submittedAt) notFound();

  const order = new Map(sub.assignment.questions.map((q, i) => [q.questionId, i]));
  const answers = [...sub.answers].sort((a, b) => (order.get(a.questionId) ?? 99) - (order.get(b.questionId) ?? 99));
  const since = { gte: sub.startedAt, lte: sub.submittedAt };
  const placeIds = sub.assignment.places.map((p) => p.placeId);
  const [aiAsks, time, visited, next] = await Promise.all([
    db.activityEvent.count({ where: { userId: sub.student.id, type: "AI_ASK", createdAt: since } }),
    db.activityEvent.aggregate({ where: { userId: sub.student.id, type: "TIME", createdAt: since }, _sum: { durationSec: true } }),
    placeIds.length
      ? db.activityEvent.findMany({
          where: { userId: sub.student.id, type: "PLACE_VIEW", placeId: { in: placeIds }, createdAt: since },
          select: { placeId: true },
          distinct: ["placeId"],
        })
      : [],
    db.submission.findFirst({
      where: { status: "SUBMITTED", id: { not: sub.id }, assignment: { classId: sub.assignment.classId } },
      orderBy: { submittedAt: "asc" },
      select: { id: true },
    }),
  ]);

  const essays: EssayItem[] = [];
  answers.forEach((a, i) => {
    if (a.question.type !== "ESSAY") return;
    essays.push({
      answerId: a.id,
      n: i + 1,
      question: a.question.text,
      rubric: a.question.rubric,
      points: a.question.points,
      text: a.text,
      score: a.score,
      comment: a.teacherComment,
      suggestion: suggestEssayGrade(a.question.rubric, a.text ?? "", a.question.points),
    });
  });
  const mcq = answers.map((a, i) => ({ ...a, n: i + 1 })).filter((a) => a.question.type === "MCQ");

  return (
    <div className="space-y-5">
      <Link href="/giao-vien/cham-bai" className="text-sm font-bold text-brand-600 hover:underline">
        ← Danh sách bài cần chấm
      </Link>

      <header className="glass p-5 sm:p-6">
        <h1 className="text-2xl font-extrabold text-brand-800">
          {sub.student.fullName} <span className="text-base font-semibold text-brand-900/60">· Lớp {sub.assignment.class.name}</span>
        </h1>
        <p className="text-sm text-brand-900/70">
          <Link href={`/giao-vien/nhiem-vu/${sub.assignment.id}`} className="font-semibold hover:underline">
            {sub.assignment.title}
          </Link>{" "}
          · Nộp lúc {fmtDate(sub.submittedAt, true)}
          {sub.gradedAt && sub.gradedBy && ` · Chấm bởi ${sub.gradedBy.fullName} lúc ${fmtDate(sub.gradedAt, true)}`}
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-2xl bg-brand-50 p-3">
            <dt className="text-xs font-semibold text-brand-900/70">Đầu vào</dt>
            <dd className="text-xl font-extrabold text-brand-800">{fmtScore(sub.preScore)}</dd>
          </div>
          <div className="rounded-2xl bg-brand-50 p-3">
            <dt className="text-xs font-semibold text-brand-900/70">Trắc nghiệm sau</dt>
            <dd className="text-xl font-extrabold text-brand-800">
              {fmtScore(sub.postMcqEarned)} <span className="text-sm font-semibold">điểm</span>
            </dd>
          </div>
          <div className="rounded-2xl bg-brand-50 p-3">
            <dt className="text-xs font-semibold text-brand-900/70">Điểm sau (thang 10)</dt>
            <dd className={cn("text-xl font-extrabold", sub.status === "GRADED" ? "text-green-700" : "text-[#6b4e00]")}>
              {sub.status === "GRADED" ? fmtScore(sub.postScore) : "Chưa đủ"}
            </dd>
          </div>
          <div className="rounded-2xl bg-brand-50 p-3">
            <dt className="flex items-center gap-1 text-xs font-semibold text-brand-900/70">
              <MapPinned className="h-3.5 w-3.5" /> Tham quan, thời gian
            </dt>
            <dd className="text-lg font-extrabold text-brand-800">
              {visited.length}/{placeIds.length} · {fmtDuration(time._sum.durationSec ?? 0)}
            </dd>
          </div>
          <div className="rounded-2xl bg-brand-50 p-3">
            <dt className="flex items-center gap-1 text-xs font-semibold text-brand-900/70">
              <Bot className="h-3.5 w-3.5" /> Hỏi Trợ lý AI
            </dt>
            <dd className="text-xl font-extrabold text-brand-800">{aiAsks} lần</dd>
          </div>
        </dl>
      </header>

      {mcq.length > 0 && (
        <details className="glass group p-5">
          <summary className="cursor-pointer list-none font-extrabold text-brand-800">
            Phần trắc nghiệm: đúng {mcq.filter((a) => a.isCorrect).length}/{mcq.length} câu <span className="text-sm font-semibold text-brand-600">(bấm để xem)</span>
          </summary>
          <ol className="mt-3 space-y-2 text-sm">
            {mcq.map((a) => (
              <li key={a.id} className="flex gap-2">
                {a.isCorrect ? <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" /> : <XCircle className="h-4 w-4 shrink-0 text-red-500" />}
                <span>
                  <strong>Câu {a.n}.</strong> {a.question.text}{" "}
                  <span className="text-brand-900/70">
                    — chọn: {a.choiceIndex === null ? "bỏ trống" : a.question.options[a.choiceIndex]}
                    {!a.isCorrect && a.question.answerIndex !== null && ` · đúng: ${a.question.options[a.question.answerIndex]}`}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </details>
      )}

      {essays.length === 0 && <p className="glass p-5 text-sm text-brand-900/75">Bài này chỉ có trắc nghiệm, đã được chấm tự động. Thầy cô có thể ghi nhận xét chung.</p>}

      <GradeForm
        essays={essays}
        teacherComment={sub.teacherComment}
        action={gradeSubmission.bind(null, sub.id)}
        nextHref={next ? `/giao-vien/cham-bai/${next.id}` : null}
      />
    </div>
  );
}
