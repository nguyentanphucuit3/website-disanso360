import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { classOptions } from "./name-entry";

// Kết quả học tập của từng học sinh cho khu Quản trị (trang "Kết quả học sinh" và tệp Excel).

export type ResultFilter = { q: string; lop: string; loc: "" | "da-lam" | "nhap-ten" };

export const NO_CLASS = "chua-co";

export function parseFilter(sp: { q?: string; lop?: string; loc?: string }): ResultFilter {
  return {
    q: (sp.q ?? "").trim().slice(0, 60),
    lop: (sp.lop ?? "").slice(0, 40),
    loc: sp.loc === "da-lam" || sp.loc === "nhap-ten" ? sp.loc : "",
  };
}

function studentWhere(f: ResultFilter): Prisma.UserWhereInput {
  return {
    role: "STUDENT",
    ...(f.q ? { fullName: { contains: f.q, mode: "insensitive" } } : {}),
    ...(f.lop ? { classId: f.lop === NO_CLASS ? null : f.lop } : {}),
    ...(f.loc === "nhap-ten" ? { nameOnly: true } : {}),
    ...(f.loc === "da-lam" ? { OR: [{ answers: { some: {} } }, { submissions: { some: { submittedAt: { not: null } } } }] } : {}),
  };
}

/** Xếp như sổ lớp: theo lớp, rồi theo tên (chữ cuối), rồi họ tên đầy đủ */
const givenName = (s: string) => s.trim().split(/\s+/).at(-1) ?? s;
const byVi = (a: string, b: string) => a.localeCompare(b, "vi", { sensitivity: "base" });

export type StudentSummary = {
  id: string;
  fullName: string;
  nameOnly: boolean;
  isActive: boolean;
  classId: string | null;
  className: string | null;
  createdAt: Date;
  practiceTotal: number;
  practiceRight: number;
  submitted: number;
  avgScore: number | null;
  lastActive: Date | null;
};

/** `id`: chỉ lấy một học sinh (xuất Excel riêng một em) */
export async function loadSummaries(f: ResultFilter, { take = 2000, id }: { take?: number; id?: string } = {}) {
  const [classes, students] = await Promise.all([
    classOptions(),
    db.user.findMany({
      where: id ? { id, role: "STUDENT" } : studentWhere(f),
      take,
      select: { id: true, fullName: true, nameOnly: true, isActive: true, classId: true, createdAt: true, lastLoginAt: true, class: { select: { name: true } } },
    }),
  ]);
  const ids = students.map((s) => s.id);
  const [practice, lastAnswer, subs] = ids.length
    ? await Promise.all([
        db.answer.groupBy({ by: ["studentId", "isCorrect"], where: { studentId: { in: ids }, phase: "PRACTICE" }, _count: { _all: true } }),
        db.answer.groupBy({ by: ["studentId"], where: { studentId: { in: ids } }, _max: { createdAt: true } }),
        db.submission.groupBy({
          by: ["studentId"],
          where: { studentId: { in: ids }, submittedAt: { not: null } },
          _count: { _all: true },
          _avg: { postScore: true },
          _max: { submittedAt: true },
        }),
      ])
    : [[], [], []];

  const p = new Map<string, { total: number; right: number }>();
  for (const r of practice) {
    const s = p.get(r.studentId) ?? { total: 0, right: 0 };
    s.total += r._count._all;
    if (r.isCorrect) s.right += r._count._all;
    p.set(r.studentId, s);
  }
  const lastA = new Map(lastAnswer.map((r) => [r.studentId, r._max.createdAt]));
  const sub = new Map(subs.map((r) => [r.studentId, r]));
  const classOrder = new Map(classes.map((c, i) => [c.id, i]));

  const rows: StudentSummary[] = students.map((s) => {
    const pr = p.get(s.id);
    const sb = sub.get(s.id);
    const times = [lastA.get(s.id), sb?._max.submittedAt, s.lastLoginAt].filter((d): d is Date => !!d);
    return {
      id: s.id,
      fullName: s.fullName,
      nameOnly: s.nameOnly,
      isActive: s.isActive,
      classId: s.classId,
      className: s.class?.name ?? null,
      createdAt: s.createdAt,
      practiceTotal: pr?.total ?? 0,
      practiceRight: pr?.right ?? 0,
      submitted: sb?._count._all ?? 0,
      avgScore: sb?._avg.postScore ?? null,
      lastActive: times.length ? new Date(Math.max(...times.map((d) => d.getTime()))) : null,
    };
  });
  rows.sort(
    (a, b) =>
      (classOrder.get(a.classId ?? "") ?? 1e9) - (classOrder.get(b.classId ?? "") ?? 1e9) ||
      byVi(givenName(a.fullName), givenName(b.fullName)) ||
      byVi(a.fullName, b.fullName),
  );
  return { classes, rows, capped: students.length >= take };
}

/** Các câu thử thách học sinh đã trả lời, mới nhất trước */
export async function loadAnswers(studentIds: string[] | null, take: number) {
  return db.answer.findMany({
    where: { phase: "PRACTICE", ...(studentIds ? { studentId: { in: studentIds } } : {}) },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      createdAt: true,
      choiceIndex: true,
      isCorrect: true,
      usedHint: true,
      studentId: true,
      question: { select: { text: true, options: true, answerIndex: true, place: { select: { name: true } } } },
    },
  });
}

/** Chữ cái + nội dung phương án em chọn */
export function choiceText(options: string[], index: number | null) {
  if (index === null) return "—";
  const letter = "ABCDEF"[index] ?? String(index + 1);
  return options[index] ? `${letter}. ${options[index]}` : letter;
}
