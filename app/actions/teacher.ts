"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertRole, canAccessClass } from "@/lib/auth";
import { recomputeSubmission } from "@/lib/assignment";
import { audit } from "@/lib/activity";
import type { FormState } from "./auth";

// Giáo viên: giao nhiệm vụ, chấm bài, quản lý câu hỏi của mình

const Ids = z.array(z.string().min(1).max(40)).max(60);

const AssignmentSchema = z.object({
  title: z.string().trim().min(3, "Tên nhiệm vụ cần ít nhất 3 kí tự").max(160),
  description: z.string().trim().max(3000).optional(),
  classId: z.string().min(1, "Chọn lớp"),
  dueAt: z.string().optional(),
  isOpen: z.string().optional(),
  places: Ids,
  pre: Ids,
  post: Ids,
});

function json(fd: FormData, key: string) {
  try {
    return JSON.parse(String(fd.get(key) ?? "[]"));
  } catch {
    return [];
  }
}

/** Tạo mới (id = null) hoặc cập nhật nhiệm vụ */
export async function saveAssignment(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const user = await assertRole("TEACHER");
  const parsed = AssignmentSchema.safeParse({
    title: fd.get("title"),
    description: fd.get("description") || undefined,
    classId: fd.get("classId"),
    dueAt: fd.get("dueAt") || undefined,
    isOpen: fd.get("isOpen") || undefined,
    places: json(fd, "places"),
    pre: json(fd, "pre"),
    post: json(fd, "post"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (!(await canAccessClass(user, d.classId))) return { error: "Bạn không phụ trách lớp này." };
  if (!d.places.length && !d.post.length) return { error: "Chọn ít nhất một địa điểm hoặc một câu hỏi sau trải nghiệm." };

  // datetime-local gửi giờ Việt Nam không kèm múi giờ
  const dueAt = d.dueAt ? new Date(`${d.dueAt}:00+07:00`) : null;
  if (dueAt && Number.isNaN(dueAt.getTime())) return { error: "Hạn nộp không hợp lệ." };

  const [placeCount, qCount] = await Promise.all([
    db.place.count({ where: { id: { in: d.places } } }),
    db.question.count({ where: { id: { in: [...new Set([...d.pre, ...d.post])] } } }),
  ]);
  if (placeCount !== new Set(d.places).size || qCount !== new Set([...d.pre, ...d.post]).size) {
    return { error: "Một số địa điểm hoặc câu hỏi không còn tồn tại, hãy tải lại trang." };
  }

  const places = [...new Set(d.places)].map((placeId, order) => ({ placeId, order }));
  const questions = [
    ...[...new Set(d.pre)].map((questionId, order) => ({ questionId, phase: "PRE" as const, order })),
    ...[...new Set(d.post)].map((questionId, order) => ({ questionId, phase: "POST" as const, order })),
  ];
  const base = { title: d.title, description: d.description || null, classId: d.classId, dueAt };

  let assignmentId = id;
  if (!id) {
    const a = await db.assignment.create({
      data: { ...base, teacherId: user.id, places: { create: places }, questions: { create: questions } },
    });
    assignmentId = a.id;
    await audit(user.id, "tao-nhiem-vu", a.id, { title: d.title });
  } else {
    const old = await db.assignment.findUnique({ where: { id }, include: { _count: { select: { submissions: true } } } });
    if (!old || !(await canAccessClass(user, old.classId))) return { error: "Không tìm thấy nhiệm vụ." };
    const locked = old._count.submissions > 0;
    await db.$transaction([
      db.assignment.update({ where: { id }, data: { ...base, classId: locked ? old.classId : d.classId, isOpen: d.isOpen === "1" } }),
      db.assignmentPlace.deleteMany({ where: { assignmentId: id } }),
      db.assignmentPlace.createMany({ data: places.map((p) => ({ ...p, assignmentId: id })) }),
      // Đã có học sinh làm bài thì giữ nguyên bộ câu hỏi để điểm không bị lệch
      ...(locked
        ? []
        : [
            db.assignmentQuestion.deleteMany({ where: { assignmentId: id } }),
            db.assignmentQuestion.createMany({ data: questions.map((q) => ({ ...q, assignmentId: id })) }),
          ]),
    ]);
    await audit(user.id, "sua-nhiem-vu", id);
  }
  revalidatePath("/giao-vien", "layout");
  revalidatePath("/hoc-tap", "layout");
  redirect(`/giao-vien/nhiem-vu/${assignmentId}`);
}

async function ownAssignment(id: string) {
  const user = await assertRole("TEACHER");
  const a = await db.assignment.findUnique({ where: { id }, select: { id: true, classId: true, isOpen: true, title: true } });
  if (!a || !(await canAccessClass(user, a.classId))) throw new Error("Không tìm thấy nhiệm vụ.");
  return { user, a };
}

export async function toggleAssignment(id: string) {
  const { user, a } = await ownAssignment(id);
  await db.assignment.update({ where: { id }, data: { isOpen: !a.isOpen } });
  await audit(user.id, a.isOpen ? "dong-nhiem-vu" : "mo-nhiem-vu", id);
  revalidatePath("/giao-vien", "layout");
  revalidatePath("/hoc-tap", "layout");
}

export async function deleteAssignment(id: string) {
  const { user, a } = await ownAssignment(id);
  await db.assignment.delete({ where: { id } });
  await audit(user.id, "xoa-nhiem-vu", id, { title: a.title });
  revalidatePath("/giao-vien", "layout");
  revalidatePath("/hoc-tap", "layout");
  redirect("/giao-vien/nhiem-vu");
}

/** Xoá bài làm để học sinh làm lại từ đầu */
export async function resetSubmission(submissionId: string) {
  const user = await assertRole("TEACHER");
  const sub = await db.submission.findUnique({ where: { id: submissionId }, include: { assignment: { select: { id: true, classId: true } } } });
  if (!sub || !(await canAccessClass(user, sub.assignment.classId))) throw new Error("Không tìm thấy bài làm.");
  await db.submission.delete({ where: { id: submissionId } });
  await audit(user.id, "cho-lam-lai", sub.assignment.id, { studentId: sub.studentId });
  revalidatePath(`/giao-vien/nhiem-vu/${sub.assignment.id}`);
  revalidatePath("/hoc-tap", "layout");
}

/** Chấm tự luận + nhận xét chung; tính lại điểm thang 10 */
export async function gradeSubmission(submissionId: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await assertRole("TEACHER");
  const sub = await db.submission.findUnique({
    where: { id: submissionId },
    include: {
      assignment: { select: { classId: true } },
      answers: { where: { phase: "POST" }, include: { question: { select: { type: true, points: true } } } },
    },
  });
  if (!sub || !(await canAccessClass(user, sub.assignment.classId))) return { error: "Không tìm thấy bài làm." };
  if (!sub.submittedAt) return { error: "Học sinh chưa nộp bài." };

  const updates = [];
  for (const ans of sub.answers.filter((a) => a.question.type === "ESSAY")) {
    const raw = String(fd.get(`score_${ans.id}`) ?? "").replace(",", ".").trim();
    const comment = String(fd.get(`comment_${ans.id}`) ?? "").trim().slice(0, 2000);
    if (raw === "") return { error: "Thầy cô cần nhập điểm cho tất cả câu tự luận." };
    const score = Number(raw);
    if (!Number.isFinite(score) || score < 0 || score > ans.question.points) {
      return { error: `Điểm mỗi câu phải từ 0 đến ${ans.question.points}.` };
    }
    updates.push(db.answer.update({ where: { id: ans.id }, data: { score: Math.round(score * 100) / 100, teacherComment: comment || null } }));
  }
  const overall = String(fd.get("teacherComment") ?? "").trim().slice(0, 3000);
  await db.$transaction([
    ...updates,
    db.submission.update({
      where: { id: submissionId },
      data: { teacherComment: overall || null, gradedAt: new Date(), gradedById: user.id },
    }),
  ]);
  await recomputeSubmission(submissionId);
  await audit(user.id, "cham-bai", submissionId);
  revalidatePath("/giao-vien", "layout");
  revalidatePath("/hoc-tap", "layout");
  return { ok: "Đã lưu điểm và nhận xét." };
}

// ───────── Ngân hàng câu hỏi ─────────

const QuestionSchema = z
  .object({
    type: z.enum(["MCQ", "ESSAY"]),
    text: z.string().trim().min(8, "Nội dung câu hỏi quá ngắn").max(1500),
    options: z.array(z.string().trim().max(400)).max(6),
    answerIndex: z.coerce.number().int().min(0).max(5).optional(),
    explanation: z.string().trim().max(2000).optional(),
    rubric: z.string().trim().max(3000).optional(),
    points: z.coerce.number().min(0.25).max(10),
    level: z.enum(["NHAN_BIET", "THONG_HIEU", "VAN_DUNG"]),
    grade: z.coerce.number().int().min(6).max(9).optional(),
    subject: z.enum(["lich-su", "dia-ly", "gddp"]),
    placeId: z.string().max(40).optional(),
    source: z.string().trim().max(200).optional(),
  })
  .superRefine((q, ctx) => {
    if (q.type !== "MCQ") return;
    const filled = q.options.filter(Boolean);
    if (filled.length < 2) ctx.addIssue({ code: "custom", message: "Câu trắc nghiệm cần ít nhất 2 phương án." });
    if (q.answerIndex === undefined || !q.options[q.answerIndex]) ctx.addIssue({ code: "custom", message: "Chọn đáp án đúng." });
  });

export async function saveQuestion(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const user = await assertRole("TEACHER");
  const options = [0, 1, 2, 3, 4, 5].map((i) => String(fd.get(`option_${i}`) ?? ""));
  const parsed = QuestionSchema.safeParse({
    type: fd.get("type"),
    text: fd.get("text"),
    options,
    answerIndex: fd.get("answerIndex") ?? undefined,
    explanation: fd.get("explanation") || undefined,
    rubric: fd.get("rubric") || undefined,
    points: fd.get("points"),
    level: fd.get("level"),
    grade: fd.get("grade") || undefined,
    subject: fd.get("subject"),
    placeId: fd.get("placeId") || undefined,
    source: fd.get("source") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const q = parsed.data;

  // Bỏ phương án trống, giữ đúng vị trí đáp án
  let answerIndex: number | null = null;
  const opts: string[] = [];
  if (q.type === "MCQ") {
    q.options.forEach((o, i) => {
      if (!o) return;
      if (i === q.answerIndex) answerIndex = opts.length;
      opts.push(o);
    });
  }
  const data = {
    type: q.type,
    text: q.text,
    options: opts,
    answerIndex,
    explanation: q.explanation || null,
    rubric: q.type === "ESSAY" ? q.rubric || null : null,
    points: q.points,
    level: q.level,
    grade: q.grade ?? null,
    subject: q.subject,
    placeId: q.placeId || null,
    source: q.source || null,
  };

  if (id) {
    const old = await db.question.findUnique({ where: { id }, select: { createdById: true } });
    if (!old) return { error: "Không tìm thấy câu hỏi." };
    if (user.role !== "ADMIN" && old.createdById !== user.id) return { error: "Thầy cô chỉ sửa được câu hỏi do mình tạo." };
    await db.question.update({ where: { id }, data });
    await audit(user.id, "sua-cau-hoi", id);
  } else {
    const created = await db.question.create({ data: { ...data, createdById: user.id } });
    await audit(user.id, "tao-cau-hoi", created.id);
  }
  revalidatePath("/giao-vien/cau-hoi");
  redirect("/giao-vien/cau-hoi");
}

export async function toggleQuestion(id: string) {
  const user = await assertRole("TEACHER");
  const q = await db.question.findUnique({ where: { id }, select: { createdById: true, isActive: true } });
  if (!q) throw new Error("Không tìm thấy câu hỏi.");
  if (user.role !== "ADMIN" && q.createdById !== user.id) throw new Error("Thầy cô chỉ ẩn được câu hỏi do mình tạo.");
  await db.question.update({ where: { id }, data: { isActive: !q.isActive } });
  await audit(user.id, q.isActive ? "an-cau-hoi" : "hien-cau-hoi", id);
  revalidatePath("/giao-vien/cau-hoi");
}
