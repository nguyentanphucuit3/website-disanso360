import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { logEvent } from "@/lib/activity";

// Ghi nhận hoạt động học tập (xem địa điểm, cảnh 360°, điểm tương tác, nghe thuyết minh, thời gian).
// Chỉ lưu khi đã đăng nhập để thống kê theo học sinh/lớp.

const Event = z.object({
  type: z.enum(["PLACE_VIEW", "SCENE_VIEW", "HOTSPOT_OPEN", "NARRATION", "TIME"]),
  placeId: z.string().max(80).optional(),
  sceneId: z.string().max(80).optional(),
  durationSec: z.number().int().min(0).max(4 * 3600).optional(),
  meta: z.record(z.string(), z.union([z.string().max(200), z.number(), z.boolean()])).optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return new NextResponse(null, { status: 204 });
  let body: unknown;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }
  const items = (Array.isArray(body) ? body : [body]).slice(0, 20);
  // Kiểm từng sự kiện: một sự kiện sai không làm mất cả lô (thời gian học, địa điểm đã xem…)
  const valid = items.flatMap((x) => {
    const e = Event.safeParse(x);
    return e.success ? [e.data] : [];
  });
  if (!valid.length) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  for (const e of valid) {
    if (e.type === "TIME" && !e.durationSec) continue;
    await logEvent({ ...e, userId: session.userId });
  }
  return new NextResponse(null, { status: 204 });
}
