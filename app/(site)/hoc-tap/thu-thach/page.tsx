import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Brain, ImageIcon, Target, Trophy } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { studentTier, TIER_INFO } from "@/lib/adaptive";
import { cn, fmtPercent } from "@/lib/utils";
import { ChallengeBox } from "@/components/tour/ChallengeBox";

export const metadata: Metadata = { title: "Thử thách tri thức" };

export default async function ChallengePage({ searchParams }: { searchParams: Promise<{ "dia-diem"?: string }> }) {
  const user = await requireRole("STUDENT");
  const { "dia-diem": slug } = await searchParams;

  const [places, mine, tier] = await Promise.all([
    db.place.findMany({
      where: { status: "PUBLISHED", questions: { some: { isActive: true, type: "MCQ" } } },
      orderBy: [{ featured: "desc" }, { order: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        coverImage: true,
        _count: { select: { questions: { where: { isActive: true, type: "MCQ" } } } },
      },
    }),
    db.answer.groupBy({ by: ["placeId", "isCorrect"], where: { studentId: user.id, phase: "PRACTICE" }, _count: true }),
    studentTier(user.id),
  ]);

  const stat = new Map<string, { right: number; total: number }>();
  for (const r of mine) {
    if (!r.placeId) continue;
    const s = stat.get(r.placeId) ?? { right: 0, total: 0 };
    s.total += r._count;
    if (r.isCorrect) s.right += r._count;
    stat.set(r.placeId, s);
  }
  const current = places.find((p) => p.slug === slug) ?? null;
  const info = TIER_INFO[tier.tier];

  return (
    <div className="space-y-6">
      <section className="glass-blue px-5 py-6 sm:px-8">
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
              <Brain className="h-8 w-8 text-gold-400" /> Thử thách tri thức
            </h1>
            <p className="mt-1 max-w-2xl text-white/90">
              Mỗi lượt 5 câu, độ khó tự điều chỉnh theo kết quả của em. Có thể xin gợi ý; sai thì xem giải thích để hiểu bài.
            </p>
          </div>
          <div className="rounded-2xl bg-white/12 px-4 py-3 ring-1 ring-white/25">
            <p className="flex items-center gap-1 text-xs text-white/80">
              <Target className="h-3.5 w-3.5" /> Mức hiện tại
            </p>
            <p className="text-xl font-extrabold text-gold-400">{tier.count ? info.label : "Chưa xếp mức"}</p>
            <p className="text-xs text-white/75">{tier.count ? `${fmtPercent(tier.percent)} đúng gần đây` : "Làm 1 lượt để xếp mức"}</p>
          </div>
        </div>
      </section>

      {current ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-3">
            <Link href="/hoc-tap/thu-thach" className="text-sm font-bold text-brand-600 hover:underline">
              ← Chọn địa điểm khác
            </Link>
            <ChallengeBox key={current.id} placeId={current.id} placeName={current.name} questionCount={current._count.questions} />
          </div>
          <aside className="glass h-fit space-y-3 p-5">
            <p className="font-extrabold text-brand-800">{current.name}</p>
            {current.coverImage && (
              <span className="relative block aspect-[16/10] overflow-hidden rounded-2xl">
                <Image src={current.coverImage} alt={`Ảnh ${current.name}`} fill sizes="380px" className="object-cover" />
              </span>
            )}
            <p className="text-sm text-brand-900/80">
              Chưa nắm chắc? Hãy{" "}
              <Link href={`/kham-pha/${current.slug}`} className="font-bold text-brand-600 underline">
                tham quan 360° và hỏi Trợ lý AI
              </Link>{" "}
              trước khi làm thử thách.
            </p>
          </aside>
        </div>
      ) : (
        <section aria-labelledby="chon" className="space-y-4">
          <h2 id="chon" className="section-bar text-xl">
            Chọn địa điểm để thử thách
          </h2>
          {places.length === 0 ? (
            <p className="glass p-6 text-center text-brand-900/75">Chưa có câu hỏi thử thách nào.</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {places.map((p) => {
                const s = stat.get(p.id);
                const pct = s?.total ? (s.right / s.total) * 100 : null;
                return (
                  <li key={p.id}>
                    <Link href={`/hoc-tap/thu-thach?dia-diem=${p.slug}`} className="glass tile-3d flex h-full gap-3 p-3">
                      <span className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-brand-100">
                        {p.coverImage ? (
                          <Image src={p.coverImage} alt="" fill sizes="96px" className="object-cover" />
                        ) : (
                          <ImageIcon className="m-auto mt-6 h-8 w-8 text-brand-400" />
                        )}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="font-extrabold leading-snug text-brand-800">{p.name}</span>
                        <span className="text-xs text-brand-900/70">{p._count.questions} câu hỏi</span>
                        <span
                          className={cn(
                            "mt-auto inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold",
                            pct === null
                              ? "bg-brand-50 text-brand-700"
                              : pct >= 80
                                ? "bg-green-50 text-green-700"
                                : pct >= 50
                                  ? "bg-gold-300/30 text-[#6b4e00]"
                                  : "bg-orange-50 text-orange-700",
                          )}
                        >
                          {pct === null ? (
                            "Chưa làm"
                          ) : (
                            <>
                              <Trophy className="h-3 w-3" /> {s!.right}/{s!.total} đúng ({fmtPercent(pct)})
                            </>
                          )}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
