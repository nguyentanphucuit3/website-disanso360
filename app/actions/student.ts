"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertRole } from "@/lib/auth";
import { getStudentAssignment, toTen } from "@/lib/assignment";
import { audit } from "@/lib/activity";
import type { FormState } from "./auth";

// Học sinh làm nhiệm vụ: kiểm tra đầu vào → tham quan → kiểm tra sau trải nghiệm → khảo sát

async function load(assignmentId: string) {
  const user = await assertRole("STUDENT");
  z.string().min(1).max(40).parse(assignmentId);
  const a = await getStudentAssignment(user, assignmentId);
  if (!a) throw new Error("Không tìm thấy nhiệm vụ.");
  return { user, a };
}

function choiceOf(formData: FormData, qid: string) {
  const v = formData.get(`q_${qid}`);
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n < 10 ? n : null;
}

export async function startAssignment(assignmentId: string) {
  const { user, a } = await load(assignmentId);
  if (!a.isOpen) throw new Error("Nhiệm vụ đã đóng.");
  await db.submission.upsert({
    where: { assignmentId_studentId: { assignmentId, studentId: user.id } },
    update: {},
    create: { assignmentId, studentId: user.id },
  });
  revalidatePath(`/hoc-tap/nhiem-vu/${assignmentId}`);
}

export async function submitPre(assignmentId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { user, a } = await load(assignmentId);
  if (!a.isOpen) return { error: "Nhiệm vụ đã đóng, em không thể nộp bài." };
  const pre = a.questions.filter((q) => q.phase === "PRE" && q.question.type === "MCQ");
  const sub = await db.submission.upsert({
    where: { assignmentId_studentId: { assignmentId, studentId: user.id } },
    update: {},
    create: { assignmentId, studentId: user.id },
  });
  if (sub.preDoneAt) return { error: "Em đã làm bài kiểm tra đầu vào rồi." };
  const missing = pre.filter((q) => choiceOf(formData, q.questionId) === null).length;
  if (missing && formData.get("confirm") !== "1") return { error: `Em còn ${missing} câu chưa trả lời.`, ok: "confirm" };

  let earned = 0;
  let max = 0;
  const rows = pre.map((q) => {
    const choice = choiceOf(formData, q.questionId);
    const correct = choice !== null && choice === q.question.answerIndex;
    max += q.question.points;
    if (correct) earned += q.question.points;
    return {
      studentId: user.id,
      questionId: q.questionId,
      submissionId: sub.id,
      phase: "PRE" as const,
      choiceIndex: choice,
      isCorrect: correct,
      score: correct ? q.question.points : 0,
    };
  });
  await db.$transaction([
    db.answer.deleteMany({ where: { submissionId: sub.id, phase: "PRE" } }),
    db.answer.createMany({ data: rows }),
    db.submission.update({ where: { id: sub.id }, data: { preScore: toTen(earned, max), preDoneAt: new Date() } }),
  ]);
  await audit(user.id, "nop-bai-truoc", assignmentId);
  revalidatePath(`/hoc-tap/nhiem-vu/${assignmentId}`);
  return { ok: "done" };
}

export async function submitPost(assignmentId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { user, a } = await load(assignmentId);
  if (!a.isOpen) return { error: "Nhiệm vụ đã đóng, em không thể nộp bài." };
  const sub = await db.submission.findUnique({ where: { assignmentId_studentId: { assignmentId, studentId: user.id } } });
  const hasPre = a.questions.some((q) => q.phase === "PRE");
  if (!sub || (hasPre && !sub.preDoneAt)) return { error: "Em cần làm bài kiểm tra đầu vào trước." };
  if (sub.submittedAt) return { error: "Em đã nộp bài rồi." };

  const post = a.questions.filter((q) => q.phase === "POST");
  const missing = post.filter((q) =>
    q.question.type === "MCQ" ? choiceOf(formData, q.questionId) === null : !String(formData.get(`q_${q.questionId}`) ?? "").trim(),
  ).length;
  if (missing && formData.get("confirm") !== "1") return { error: `Em còn ${missing} câu chưa trả lời.`, ok: "confirm" };

  let mcq = 0;
  let max = 0;
  let essays = 0;
  const rows = post.map((q) => {
    max += q.question.points;
    if (q.question.type === "ESSAY") {
      const text = String(formData.get(`q_${q.questionId}`) ?? "").trim().slice(0, 5000);
      essays++;
      return {
        studentId: user.id,
        questionId: q.questionId,
        submissionId: sub.id,
        phase: "POST" as const,
        text: text || null,
        // Bỏ trống câu tự luận: 0 điểm, giáo viên không cần chấm
        score: text ? null : 0,
        isCorrect: null,
      };
    }
    const choice = choiceOf(formData, q.questionId);
    const correct = choice !== null && choice === q.question.answerIndex;
    if (correct) mcq += q.question.points;
    return {
      studentId: user.id,
      questionId: q.questionId,
      submissionId: sub.id,
      phase: "POST" as const,
      choiceIndex: choice,
      isCorrect: correct,
      score: correct ? q.question.points : 0,
    };
  });
  const needGrading = rows.some((r) => r.score === null);
  const now = new Date();
  await db.$transaction([
    db.answer.deleteMany({ where: { submissionId: sub.id, phase: "POST" } }),
    db.answer.createMany({ data: rows }),
    db.submission.update({
      where: { id: sub.id },
      data: {
        postMcqEarned: mcq,
        essayEarned: needGrading ? null : 0,
        maxPoints: max,
        submittedAt: now,
        status: needGrading ? "SUBMITTED" : "GRADED",
        postScore: needGrading ? null : toTen(mcq, max),
        gradedAt: needGrading ? null : now,
      },
    }),
  ]);
  await audit(user.id, "nop-bai-sau", assignmentId, { essays });
  revalidatePath(`/hoc-tap/nhiem-vu/${assignmentId}`);
  revalidatePath("/hoc-tap");
  return { ok: "done" };
}

const Survey = z.object({
  q1: z.coerce.number().int().min(1).max(5),
  q2: z.coerce.number().int().min(1).max(5),
  q3: z.coerce.number().int().min(1).max(5),
  q4: z.coerce.number().int().min(1).max(5),
  q5: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
  assignmentId: z.string().max(40).optional(),
});

export async function submitSurvey(_: FormState, formData: FormData): Promise<FormState> {
  const user = await assertRole("STUDENT");
  const parsed = Survey.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Em hãy chọn mức độ cho cả 5 câu nhé." };
  const { comment, assignmentId, ...scores } = parsed.data;
  if (assignmentId) {
    const a = await getStudentAssignment(user, assignmentId);
    if (!a) return { error: "Không tìm thấy nhiệm vụ." };
  }
  const existing = await db.surveyResponse.findFirst({ where: { userId: user.id, assignmentId: assignmentId || null } });
  const data = { ...scores, comment: comment || null, classId: user.classId, assignmentId: assignmentId || null };
  if (existing) await db.surveyResponse.update({ where: { id: existing.id }, data });
  else await db.surveyResponse.create({ data: { ...data, userId: user.id } });
  revalidatePath("/hoc-tap");
  return { ok: "Cảm ơn em đã hoàn thành khảo sát!" };
}
