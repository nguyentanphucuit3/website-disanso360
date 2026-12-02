import "server-only";
import { db } from "./db";
import { canAccessClass, teacherClassIds, type CurrentUser } from "./auth";
import { tierFromPercent, TIER_INFO } from "./adaptive";
import { avg, needsFigure } from "./utils";
import { LEVEL_LABEL } from "./constants";

// Truy vấn dùng chung cho khu giáo viên: nhiệm vụ, chấm bài, thống kê lớp, xuất Excel

/** Nhiệm vụ mà giáo viên được quản lý (dạy lớp đó) – quản trị viên xem được tất cả */
export async function getTeacherAssignment(user: CurrentUser, id: string) {
  const a = await db.assignment.findUnique({
    where: { id },
    include: {
      class: { select: { id: true, name: true, grade: true } },
      teacher: { select: { fullName: true } },
      places: { orderBy: { order: "asc" }, include: { place: { select: { id: true, name: true, slug: true } } } },
      questions: {
        orderBy: [{ phase: "asc" }, { order: "asc" }],
        include: { question: { select: { id: true, type: true, text: true, level: true, points: true } } },
      },
      _count: { select: { submissions: true } },
    },
  });
  if (!a || !(await canAccessClass(user, a.classId))) return null;
  return a;
}

export type ClassReport = NonNullable<Awaited<ReturnType<typeof classReport>>>;

/** Số liệu tổng hợp của một lớp: từng học sinh, từng nhiệm vụ, mức độ câu hỏi, khảo sát */
export async function classReport(classId: string) {
  const cls = await db.class.findUnique({ where: { id: classId }, include: { school: { select: { name: true } } } });
  if (!cls) return null;
  const students = await db.user.findMany({
    where: { classId, role: "STUDENT" },
    orderBy: [{ isActive: "desc" }, { fullName: "asc" }],
    select: { id: true, fullName: true, username: true, isActive: true, lastLoginAt: true },
  });
  const ids = students.map((s) => s.id);

  const [assignments, answers, events, visits, surveys] = await Promise.all([
    db.assignment.findMany({
      where: { classId },
      orderBy: { createdAt: "asc" },
      include: {
        submissions: { select: { studentId: true, status: true, preScore: true, postScore: true, submittedAt: true } },
        _count: { select: { questions: { where: { phase: "PRE" } } } },
      },
    }),
    db.answer.findMany({
      where: { studentId: { in: ids }, isCorrect: { not: null } },
      orderBy: { createdAt: "desc" },
      select: { studentId: true, isCorrect: true, phase: true, question: { select: { level: true } } },
    }),
    db.activityEvent.groupBy({
      by: ["userId", "type"],
      where: { userId: { in: ids }, type: { in: ["AI_ASK", "HINT", "HOTSPOT_OPEN", "TIME", "NARRATION"] } },
      _count: true,
      _sum: { durationSec: true },
    }),
    db.activityEvent.findMany({
      where: { userId: { in: ids }, type: "PLACE_VIEW", placeId: { not: null } },
      select: { userId: true, placeId: true },
      distinct: ["userId", "placeId"],
    }),
    db.surveyResponse.findMany({
      where: { userId: { in: ids } },
      orderBy: { createdAt: "desc" },
      select: { q1: true, q2: true, q3: true, q4: true, q5: true, comment: true, createdAt: true, user: { select: { fullName: true } } },
    }),
  ]);

  const ev = (uid: string, type: string) => events.find((e) => e.userId === uid && e.type === type);

  const rows = students.map((s) => {
    const mine = answers.filter((a) => a.studentId === s.id);
    const practice = mine.filter((a) => a.phase === "PRACTICE");
    const recent = mine.slice(0, 10);
    const recentPct = recent.length ? (recent.filter((a) => a.isCorrect).length / recent.length) * 100 : null;
    const subs = assignments.flatMap((a) => a.submissions.filter((x) => x.studentId === s.id).map((x) => ({ ...x, hasPre: a._count.questions > 0 })));
    const graded = subs.filter((x) => x.status === "GRADED");
    const paired = graded.filter((x) => x.hasPre && x.preScore !== null && x.postScore !== null);
    return {
      ...s,
      tier: recent.length ? TIER_INFO[tierFromPercent(recentPct)].label : "Chưa xếp",
      recentPct,
      practiceRight: practice.filter((a) => a.isCorrect).length,
      practiceTotal: practice.length,
      submitted: subs.filter((x) => x.submittedAt).length,
      avgPre: avg(subs.filter((x) => x.hasPre).map((x) => x.preScore)),
      avgPost: avg(graded.map((x) => x.postScore)),
      gain: paired.length ? avg(paired.map((x) => x.postScore! - x.preScore!)) : null,
      timeSec: ev(s.id, "TIME")?._sum.durationSec ?? 0,
      aiAsks: ev(s.id, "AI_ASK")?._count ?? 0,
      hints: ev(s.id, "HINT")?._count ?? 0,
      hotspots: ev(s.id, "HOTSPOT_OPEN")?._count ?? 0,
      narrations: ev(s.id, "NARRATION")?._count ?? 0,
      places: visits.filter((v) => v.userId === s.id).length,
    };
  });

  const perAssignment = assignments.map((a) => {
    const hasPre = a._count.questions > 0;
    const graded = a.submissions.filter((x) => x.status === "GRADED");
    const paired = graded.filter((x) => hasPre && x.preScore !== null && x.postScore !== null);
    return {
      id: a.id,
      title: a.title,
      isOpen: a.isOpen,
      dueAt: a.dueAt,
      hasPre,
      started: a.submissions.length,
      submitted: a.submissions.filter((x) => x.submittedAt).length,
      waiting: a.submissions.filter((x) => x.status === "SUBMITTED").length,
      graded: graded.length,
      avgPre: hasPre ? avg(a.submissions.map((x) => x.preScore)) : null,
      avgPost: avg(graded.map((x) => x.postScore)),
      gain: paired.length ? avg(paired.map((x) => x.postScore! - x.preScore!)) : null,
      // Tỉ lệ bài sau đạt từ 5 điểm
      passRate: graded.length ? (graded.filter((x) => (x.postScore ?? 0) >= 5).length / graded.length) * 100 : null,
    };
  });

  const byLevel = (Object.keys(LEVEL_LABEL) as (keyof typeof LEVEL_LABEL)[]).map((lv) => {
    const list = answers.filter((a) => a.question.level === lv);
    return {
      level: lv,
      label: LEVEL_LABEL[lv],
      right: list.filter((a) => a.isCorrect).length,
      total: list.length,
      percent: list.length ? (list.filter((a) => a.isCorrect).length / list.length) * 100 : null,
    };
  });

  const survey = {
    count: surveys.length,
    means: (["q1", "q2", "q3", "q4", "q5"] as const).map((k) => avg(surveys.map((r) => r[k]))),
    comments: surveys.filter((r) => r.comment).map((r) => ({ who: r.user.fullName, text: r.comment!, at: r.createdAt })),
    rows: surveys,
  };

  const active = rows.filter((r) => r.isActive);
  const totals = {
    students: active.length,
    loggedIn: active.filter((r) => r.lastLoginAt).length,
    avgTimeSec: avg(active.map((r) => r.timeSec)) ?? 0,
    aiAsks: active.reduce((s, r) => s + r.aiAsks, 0),
    aiUsers: active.filter((r) => r.aiAsks > 0).length,
    avgPlaces: avg(active.map((r) => r.places)) ?? 0,
    avgPre: avg(perAssignment.map((a) => a.avgPre)),
    avgPost: avg(perAssignment.map((a) => a.avgPost)),
    gain: avg(perAssignment.map((a) => a.gain)),
    tiers: ["Cơ bản", "Củng cố", "Nâng cao", "Chưa xếp"].map((t) => ({ label: t, count: active.filter((r) => r.tier === t).length })),
  };

  return { cls, rows, perAssignment, byLevel, survey, totals };
}

/** Dữ liệu cho biểu mẫu giao nhiệm vụ: lớp phụ trách, địa điểm, ngân hàng câu hỏi */
export async function assignmentFormData(user: CurrentUser) {
  const classIds = await teacherClassIds(user);
  const [classes, places, questions] = await Promise.all([
    db.class.findMany({ where: { id: { in: classIds } }, orderBy: [{ grade: "asc" }, { name: "asc" }], select: { id: true, name: true, grade: true } }),
    db.place.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ featured: "desc" }, { order: "asc" }],
      select: { id: true, name: true, grades: true, _count: { select: { scenes: true } } },
    }),
    db.question.findMany({
      where: { isActive: true },
      orderBy: [{ grade: "asc" }, { createdAt: "asc" }],
      select: { id: true, type: true, text: true, level: true, grade: true, placeId: true, points: true },
    }),
  ]);
  return {
    classes,
    places: places.map((p) => ({ id: p.id, name: p.name, grades: p.grades, has360: p._count.scenes > 0 })),
    questions: questions.map((q) => ({ ...q, figure: needsFigure(q.text) })),
  };
}

/** Giờ Việt Nam dạng yyyy-MM-ddTHH:mm cho ô datetime-local */
export function toLocalInput(d: Date | null) {
  if (!d) return "";
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  return vn.toISOString().slice(0, 16);
}
