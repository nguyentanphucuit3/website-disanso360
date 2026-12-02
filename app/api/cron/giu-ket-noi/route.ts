import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hasDatabase } from "@/lib/db-url";

// Vercel Cron gọi mỗi ngày một lần (xem vercel.json). Ghi một dòng nhỏ để Supabase gói miễn phí
// thấy cơ sở dữ liệu còn hoạt động và không tạm dừng dự án sau 7 ngày vắng học sinh (nghỉ hè, nghỉ Tết…).
// Có CRON_SECRET thì Vercel gửi kèm "Authorization: Bearer <CRON_SECRET>"; yêu cầu khác bị từ chối.

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Không có quyền" }, { status: 401 });
  }
  if (!hasDatabase()) return NextResponse.json({ ok: true, skipped: "Bản trưng bày chưa có cơ sở dữ liệu" });
  const at = new Date();
  await db.heartbeat.upsert({ where: { id: 1 }, create: { id: 1, at }, update: { at } });
  return NextResponse.json({ ok: true, at: at.toISOString() });
}
