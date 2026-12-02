import "server-only";
import type { Level } from "@prisma/client";
import { db } from "./db";
import { snapshot, staticMode } from "./static-data";
import { needsFigure, shuffle } from "./utils";

// Học tập thích ứng theo quy tắc: <50% Cơ bản · 50–79% Củng cố · ≥80% Nâng cao

export type Tier = "CO_BAN" | "CUNG_CO" | "NANG_CAO";

export const TIER_INFO: Record<Tier, { label: string; color: string; advice: string }> = {
  CO_BAN: { label: "Cơ bản", color: "#f97316", advice: "Ôn lại kiến thức, AI gợi ý chi tiết" },
  CUNG_CO: { label: "Củng cố", color: "#2563eb", advice: "Luyện tập thêm, AI giải thích lỗi sai" },
  NANG_CAO: { label: "Nâng cao", color: "#16a34a", advice: "Câu hỏi vận dụng, mở rộng kiến thức" },
};

export function tierFromPercent(p: number | null | undefined): Tier {
  if (p === null || p === undefined) return "CO_BAN";
  if (p < 50) return "CO_BAN";
  if (p < 80) return "CUNG_CO";
  return "NANG_CAO";
}

/** Tỉ lệ cơ cấu mức độ câu hỏi theo từng nhóm năng lực */
const MIX: Record<Tier, Level[]> = {
  CO_BAN: ["NHAN_BIET", "NHAN_BIET", "NHAN_BIET", "THONG_HIEU", "NHAN_BIET"],
  CUNG_CO: ["NHAN_BIET", "THONG_HIEU", "THONG_HIEU", "NHAN_BIET", "THONG_HIEU"],
  NANG_CAO: ["THONG_HIEU", "VAN_DUNG", "THONG_HIEU", "VAN_DUNG", "VAN_DUNG"],
};

/** Mức năng lực hiện tại của học sinh với một địa điểm (10 câu gần nhất), nếu chưa có thì theo toàn bộ */
export async function studentTier(studentId: string, placeId?: string | null) {
  const recent = await db.answer.findMany({
    where: {
      studentId,
      isCorrect: { not: null },
      ...(placeId ? { OR: [{ placeId }, { question: { placeId } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { isCorrect: true },
  });
  if (recent.length < 3 && placeId) return studentTier(studentId, null);
  if (!recent.length) return { tier: "CO_BAN" as Tier, percent: null as number | null, count: 0 };
  const percent = (recent.filter((a) => a.isCorrect).length / recent.length) * 100;
  return { tier: tierFromPercent(percent), percent, count: recent.length };
}

/** Chọn câu hỏi trắc nghiệm cho "Thử thách khám phá" theo mức năng lực */
export async function pickChallenge(placeId: string, tier: Tier, n = 5, excludeIds: string[] = []) {
  const pool = staticMode()
    ? snapshot.questions
        .filter((q) => q.placeId === placeId && !excludeIds.includes(q.id))
        .map(({ id, text, options, level, source }) => ({ id, text, options, level, source }))
    : await db.question.findMany({
        where: { placeId, type: "MCQ", isActive: true, id: { notIn: excludeIds } },
        select: { id: true, text: true, options: true, level: true, source: true },
      });
  const byLevel = new Map<Level, typeof pool>();
  // bỏ câu cần xem bảng/hình trong sách: học sinh không có trên web
  for (const q of shuffle(pool.filter((x) => !needsFigure(x.text)))) byLevel.set(q.level, [...(byLevel.get(q.level) ?? []), q]);
  const picked: typeof pool = [];
  for (const lv of MIX[tier].slice(0, n)) {
    const list = byLevel.get(lv);
    const q = list?.shift() ?? [...byLevel.values()].find((l) => l.length)?.shift();
    if (q) picked.push(q);
  }
  return picked;
}
