import "server-only";
import { db } from "./db";
import type { CurrentUser } from "./auth";

// Truy vấn dùng chung cho nhiệm vụ học tập

/** Nhiệm vụ mà học sinh được làm (thuộc lớp của em) */
export async function getStudentAssignment(user: CurrentUser, assignmentId: string) {
  const a = await db.assignment.findUnique({
    where: { id: assignmentId },
    include: {
      class: { select: { id: true, name: true } },
      teacher: { select: { fullName: true } },
      places: {
        orderBy: { order: "asc" },
        include: { place: { select: { id: true, slug: true, name: true, summary: true, coverImage: true, _count: { select: { scenes: true } } } } },
      },
      questions: {
        orderBy: { order: "asc" },
        include: {
          question: {
            select: { id: true, type: true, text: true, options: true, points: true, level: true, source: true, answerIndex: true, explanation: true, rubric: true },
          },
        },
      },
    },
  });
  if (!a) return null;
  if (user.role !== "ADMIN" && a.classId !== user.classId) return null;
  return a;
}

export type StudentAssignment = NonNullable<Awaited<ReturnType<typeof getStudentAssignment>>>;

/** Điểm thang 10, làm tròn 0,1 */
export function toTen(earned: number, max: number) {
  if (!max) return null;
  return Math.round((earned / max) * 100) / 10;
}

/** Tính lại điểm sau trải nghiệm khi đã chấm đủ tự luận */
export async function recomputeSubmission(submissionId: string) {
  const sub = await db.submission.findUniqueOrThrow({
    where: { id: submissionId },
    include: { answers: { where: { phase: "POST" }, include: { question: { select: { type: true, points: true } } } } },
  });
  const essays = sub.answers.filter((a) => a.question.type === "ESSAY");
  const allGraded = essays.every((a) => a.score !== null);
  const essayEarned = essays.reduce((s, a) => s + (a.score ?? 0), 0);
  const mcq = sub.postMcqEarned ?? 0;
  const max = sub.maxPoints ?? 0;
  return db.submission.update({
    where: { id: submissionId },
    data: {
      essayEarned,
      postScore: allGraded ? toTen(mcq + essayEarned, max) : null,
      status: allGraded && sub.submittedAt ? "GRADED" : sub.status,
    },
  });
}

/** Các địa điểm học sinh đã mở kể từ một thời điểm */
export async function visitedPlaceIds(studentId: string, placeIds: string[], since?: Date) {
  if (!placeIds.length) return new Set<string>();
  const rows = await db.activityEvent.findMany({
    where: { userId: studentId, type: "PLACE_VIEW", placeId: { in: placeIds }, ...(since ? { createdAt: { gte: since } } : {}) },
    select: { placeId: true },
    distinct: ["placeId"],
  });
  return new Set(rows.map((r) => r.placeId!));
}
