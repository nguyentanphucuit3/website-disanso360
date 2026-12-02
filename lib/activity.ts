import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { staticMode } from "./static-data";

// Bản trưng bày (chưa có cơ sở dữ liệu) không ghi nhật kí.

export async function logEvent(e: {
  userId?: string | null;
  type: string;
  placeId?: string | null;
  sceneId?: string | null;
  durationSec?: number | null;
  meta?: Prisma.InputJsonValue;
}) {
  if (staticMode()) return;
  try {
    await db.activityEvent.create({ data: { ...e, userId: e.userId ?? null } });
  } catch {
    // không chặn trải nghiệm nếu ghi nhật ký lỗi
  }
}

export async function audit(userId: string | null, action: string, target?: string, detail?: Prisma.InputJsonValue) {
  if (staticMode()) return;
  try {
    await db.auditLog.create({ data: { userId, action, target, detail } });
  } catch {
    // bỏ qua
  }
}
