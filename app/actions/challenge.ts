"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { findQuestion } from "@/lib/public-data";
import { pickChallenge, studentTier, TIER_INFO, type Tier } from "@/lib/adaptive";
import { explainWrong, hintFor } from "@/lib/ai";
import { logEvent } from "@/lib/activity";
import { LEVEL_LABEL } from "@/lib/constants";
import { staticMode } from "@/lib/static-data";
import { classOptions, type ClassOption } from "@/lib/name-entry";

// "Thử thách khám phá" tại từng địa điểm: câu hỏi chọn theo mức năng lực,
// đáp án chỉ gửi về trình duyệt sau khi học sinh đã chọn.

export type ChallengeQuestion = { id: string; text: string; options: string[]; level: string; levelLabel: string; source: string | null };
export type ChallengeStart = {
  tier: Tier;
  tierLabel: string;
  advice: string;
  percent: number | null;
  loggedIn: boolean;
  /** Có cơ sở dữ liệu để lưu kết quả (bản trưng bày thì không) */
  canSave: boolean;
  /** Học sinh đang làm bài: kết quả được lưu cho em này */
  who: { fullName: string; className: string | null; nameOnly: boolean } | null;
  /** Chưa vào học: danh sách lớp để em nhập họ tên + chọn lớp trước khi làm */
  classes: ClassOption[];
  questions: ChallengeQuestion[];
};

const Id = z.string().min(1).max(40);

async function tierOf(placeId: string) {
  const user = await getCurrentUser();
  if (user?.role !== "STUDENT") return { user, tier: "CUNG_CO" as Tier, percent: null as number | null };
  const t = await studentTier(user.id, placeId);
  return { user, tier: t.tier, percent: t.percent };
}

export async function startChallenge(placeId: string, excludeIds: string[] = []): Promise<ChallengeStart> {
  Id.parse(placeId);
  const exclude = z.array(Id).max(200).parse(excludeIds);
  const { user, tier, percent } = await tierOf(placeId);
  let picked = await pickChallenge(placeId, tier, 5, exclude);
  if (picked.length < 3 && exclude.length) picked = await pickChallenge(placeId, tier, 5);
  const canSave = !staticMode();
  const cls = user?.role === "STUDENT" && user.classId ? await db.class.findUnique({ where: { id: user.classId }, select: { name: true } }) : null;
  return {
    tier,
    tierLabel: TIER_INFO[tier].label,
    advice: TIER_INFO[tier].advice,
    percent,
    loggedIn: !!user,
    canSave,
    who: user?.role === "STUDENT" ? { fullName: user.fullName, className: cls?.name ?? null, nameOnly: user.nameOnly } : null,
    classes: canSave && !user ? await classOptions() : [],
    questions: picked.map((q) => ({
      id: q.id,
      text: q.text,
      options: q.options,
      level: q.level,
      levelLabel: LEVEL_LABEL[q.level],
      source: q.source,
    })),
  };
}

export async function checkAnswer(questionId: string, choice: number, usedHint: boolean) {
  Id.parse(questionId);
  const chosen = z.number().int().min(0).max(9).parse(choice);
  const q = await findQuestion(questionId);
  if (!q || q.type !== "MCQ" || q.answerIndex === null) throw new Error("Không tìm thấy câu hỏi");
  const correct = chosen === q.answerIndex;
  const user = await getCurrentUser();
  if (user?.role === "STUDENT") {
    await db.answer.create({
      data: {
        studentId: user.id,
        questionId: q.id,
        phase: "PRACTICE",
        placeId: q.placeId,
        choiceIndex: chosen,
        isCorrect: correct,
        score: correct ? 1 : 0,
        usedHint: !!usedHint,
      },
    });
  }
  const explanation = correct ? q.explanation : await explainWrong(q, chosen);
  return { correct, answerIndex: q.answerIndex, explanation: explanation ?? null };
}

export async function getHint(questionId: string, placeId: string) {
  Id.parse(questionId);
  Id.parse(placeId);
  const q = await findQuestion(questionId);
  if (!q) throw new Error("Không tìm thấy câu hỏi");
  const { user, tier } = await tierOf(placeId);
  if (user) await logEvent({ userId: user.id, type: "HINT", placeId, meta: { questionId } });
  return hintFor(q, tier);
}

/** Mức năng lực sau lượt thử thách (để hiển thị tiến bộ) */
export async function currentTier(placeId: string) {
  Id.parse(placeId);
  const { tier, percent } = await tierOf(placeId);
  return { tier, tierLabel: TIER_INFO[tier].label, percent };
}
