import type { Metadata } from "next";
import Link from "next/link";
import { Bot, Clock, Lightbulb, MapPinned, TrendingUp } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { LEVEL_LABEL } from "@/lib/constants";
import { avg, cn, fmtDate, fmtDuration, fmtScore } from "@/lib/utils";
import { ScoreChartLazy } from "@/components/learn/ScoreChartLazy";
import { MeterList, type Meter } from "@/components/learn/MeterList";

export const metadata: Metadata = { title: "Kết quả học tập" };

const STATUS = { IN_PROGRESS: "Đang làm", SUBMITTED: "Chờ chấm", GRADED: "Đã chấm" } as const;

export default async function StudentResults() {
  const user = await requireRole("STUDENT");
  const [subs, practice, events, time, places] = await Promise.all([
    db.submission.findMany({
      where: { studentId: user.id },
      orderBy: { startedAt: "asc" },
      include: { assignment: { select: { id: true, title: true, _count: { select: { questions: { where: { phase: "PRE" } } } } } } },
    }),
    db.answer.findMany({
      where: { studentId: user.id, phase: "PRACTICE", isCorrect: { not: null } },
      select: { isCorrect: true, placeId: true, question: { select: { level: true } } },
    }),
    db.activityEvent.groupBy({ by: ["type"], where: { userId: user.id, type: { in: ["AI_ASK", "HINT", "HOTSPOT_OPEN"] } }, _count: true }),
    db.activityEvent.aggregate({ where: { userId: user.id, type: "TIME" }, _sum: { durationSec: true } }),
    db.place.findMany({ select: { id: true, name: true } }),
  ]);

  const count = (t: string) => events.find((e) => e.type === t)?._count ?? 0;
  const placeName = new Map(places.map((p) => [p.id, p.name]));

  const tally = (key: (a: (typeof practice)[number]) => string | null) => {
    const m = new Map<string, { right: number; total: number }>();
    for (const a of practice) {
      const k = key(a);
      if (!k) continue;
      const s = m.get(k) ?? { right: 0, total: 0 };
      s.total++;
      if (a.isCorrect) s.right++;
      m.set(k, s);
    }
    return m;
  };
  const toMeters = (m: Map<string, { right: number; total: number }>, label: (k: string) => string): Meter[] =>
    [...m.entries()].map(([k, s]) => ({ label: label(k), percent: (s.right / s.total) * 100, detail: `${s.right}/${s.total} câu` }));

  const byPlace = toMeters(tally((a) => a.placeId), (k) => placeName.get(k) ?? "Khác").sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0));
  const levelOrder = Object.keys(LEVEL_LABEL) as (keyof typeof LEVEL_LABEL)[];
  const lv = tally((a) => a.question.level);
  const byLevel = levelOrder.filter((k) => lv.has(k)).flatMap((k) => toMeters(new Map([[k, lv.get(k)!]]), () => LEVEL_LABEL[k]));

  const done = subs.filter((s) => s.submittedAt);
  const rows = done.map((s) => ({
    name: s.assignment.title,
    pre: s.assignment._count.questions ? s.preScore : null,
    post: s.status === "GRADED" ? s.postScore : null,
    pending: s.status !== "GRADED",
  }));
  const pairs = done.filter((s) => s.status === "GRADED" && s.preScore !== null && s.postScore !== null && s.assignment._count.questions);
  const gain = pairs.length ? avg(pairs.map((s) => s.postScore! - s.preScore!)) : null;

  return (
    <div className="space-y-6">
      <h1 className="section-bar text-2xl sm:text-3xl">Kết quả học tập của em</h1>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: TrendingUp, label: "Tiến bộ trung bình", value: gain === null ? "—" : `${gain >= 0 ? "+" : ""}${fmtScore(gain)} điểm`, sub: `${pairs.length} nhiệm vụ có điểm trước – sau` },
          { icon: Clock, label: "Thời gian học", value: fmtDuration(time._sum.durationSec ?? 0), sub: "trên website" },
          { icon: Bot, label: "Hỏi Trợ lý AI", value: `${count("AI_ASK")} lần`, sub: `${count("HINT")} lần xin gợi ý` },
          { icon: MapPinned, label: "Hiện vật đã xem", value: `${count("HOTSPOT_OPEN")}`, sub: "điểm thông tin 360°" },
        ].map((k) => (
          <div key={k.label} className="glass p-4">
            <dt className="flex items-center gap-1.5 text-sm font-semibold text-brand-900/75">
              <k.icon className="h-4 w-4 text-brand-600" /> {k.label}
            </dt>
            <dd className="mt-1 text-2xl font-extrabold text-brand-800">{k.value}</dd>
            <dd className="text-xs text-brand-900/65">{k.sub}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="bieu-do" className="glass p-5 sm:p-6">
        <h2 id="bieu-do" className="text-lg font-extrabold text-brand-800">
          Điểm trước và sau trải nghiệm
        </h2>
        <p className="mb-3 text-sm text-brand-900/70">Thang điểm 10. Cột cam thấp hơn cột xanh nghĩa là em cần ôn lại nhiệm vụ đó.</p>
        {rows.length ? (
          <ScoreChartLazy rows={rows} />
        ) : (
          <p className="rounded-2xl bg-white/70 p-6 text-center text-brand-900/70">
            Em chưa nộp nhiệm vụ nào.{" "}
            <Link href="/hoc-tap" className="font-bold text-brand-600 underline">
              Xem nhiệm vụ
            </Link>
          </p>
        )}

        {subs.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <caption className="sr-only">Bảng điểm các nhiệm vụ</caption>
              <thead className="text-brand-900/70">
                <tr className="border-b border-brand-100">
                  <th scope="col" className="py-2 pr-3 font-semibold">Nhiệm vụ</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Trạng thái</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Trước</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Sau</th>
                  <th scope="col" className="py-2 pl-3 font-semibold">Ngày nộp</th>
                </tr>
              </thead>
              <tbody>
                {subs.map((s) => (
                  <tr key={s.id} className="border-b border-brand-50 last:border-0">
                    <th scope="row" className="py-2 pr-3 font-semibold text-brand-900">
                      <Link href={`/hoc-tap/nhiem-vu/${s.assignment.id}`} className="hover:underline">
                        {s.assignment.title}
                      </Link>
                    </th>
                    <td className="px-3 py-2">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-bold",
                          s.status === "GRADED" ? "bg-green-50 text-green-700" : s.status === "SUBMITTED" ? "bg-gold-300/30 text-[#6b4e00]" : "bg-brand-50 text-brand-700",
                        )}
                      >
                        {STATUS[s.status]}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{s.assignment._count.questions ? fmtScore(s.preScore) : "—"}</td>
                    <td className="px-3 py-2 text-right font-bold tabular-nums">{fmtScore(s.postScore)}</td>
                    <td className="py-2 pl-3 text-brand-900/75">{fmtDate(s.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="dia-diem" className="glass p-5 sm:p-6">
          <h2 id="dia-diem" className="mb-1 text-lg font-extrabold text-brand-800">
            Tỉ lệ đúng theo địa điểm
          </h2>
          <p className="mb-4 text-sm text-brand-900/70">Tính từ các câu Thử thách tri thức em đã làm.</p>
          <MeterList rows={byPlace} empty="Em chưa làm thử thách nào." />
        </section>
        <section aria-labelledby="muc-do" className="glass p-5 sm:p-6">
          <h2 id="muc-do" className="mb-1 text-lg font-extrabold text-brand-800">
            Tỉ lệ đúng theo mức độ câu hỏi
          </h2>
          <p className="mb-4 text-sm text-brand-900/70">Nhận biết → Thông hiểu → Vận dụng.</p>
          <MeterList rows={byLevel} empty="Em chưa làm thử thách nào." />
          {byLevel.length > 0 && (
            <p className="mt-4 flex gap-2 rounded-2xl bg-brand-50 p-3 text-sm text-brand-900">
              <Lightbulb className="h-5 w-5 shrink-0 text-brand-600" />
              Mức nào thấp nhất, em hãy{" "}
              <Link href="/hoc-tap/thu-thach" className="font-bold text-brand-600 underline">
                luyện thêm
              </Link>{" "}
              và hỏi Trợ lý AI phần chưa hiểu.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
