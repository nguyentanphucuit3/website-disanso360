import { NextResponse } from "next/server";
import { z } from "zod";
import { answerQuestion } from "@/lib/ai";
import { getSession } from "@/lib/auth";
import { logEvent } from "@/lib/activity";

const Body = z.object({ question: z.string().trim().min(1).max(500), placeId: z.string().optional().nullable() });

// Giới hạn đơn giản: 30 câu hỏi / phút / địa chỉ IP
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 30;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return NextResponse.json({ error: "Em hỏi nhanh quá, đợi một chút rồi hỏi tiếp nhé!" }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Câu hỏi không hợp lệ." }, { status: 400 });
  const session = await getSession();
  const reply = await answerQuestion(parsed.data.question, { placeId: parsed.data.placeId });
  await logEvent({
    userId: session?.userId,
    type: "AI_ASK",
    placeId: parsed.data.placeId ?? null,
    meta: { q: parsed.data.question, mode: reply.mode, top: reply.sources[0]?.title ?? null },
  });
  return NextResponse.json(reply);
}
