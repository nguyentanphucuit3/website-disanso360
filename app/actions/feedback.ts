"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { FEEDBACK_CATEGORIES } from "@/lib/constants";
import { staticMode } from "@/lib/static-data";
import type { FormState } from "./auth";

const Schema = z.object({
  category: z.enum(Object.keys(FEEDBACK_CATEGORIES) as [string, ...string[]]),
  message: z.string().trim().min(5, "Nội dung quá ngắn (ít nhất 5 kí tự)").max(2000, "Nội dung tối đa 2000 kí tự"),
  website: z.string().max(0).optional(), // trường bẫy chống spam, người dùng không nhìn thấy
});

export async function sendFeedback(_: FormState, formData: FormData): Promise<FormState> {
  if (staticMode()) return { error: "Bản trưng bày chưa nhận phản hồi qua website. Em hãy báo trực tiếp cho nhóm nhé." };
  const parsed = Schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const session = await getSession();
  if (session) {
    const recent = await db.feedback.count({
      where: { userId: session.userId, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
    });
    if (recent >= 10) return { error: "Em đã gửi nhiều phản hồi trong 1 giờ qua, thử lại sau nhé." };
  }
  await db.feedback.create({
    data: { userId: session?.userId ?? null, category: parsed.data.category, message: parsed.data.message },
  });
  return { ok: "Cảm ơn em! Nhóm đã nhận được phản hồi." };
}
