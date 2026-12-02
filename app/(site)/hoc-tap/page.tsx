import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, CheckCircle2, Clock, Compass, Hourglass, PlayCircle, Sparkles, Target, Brain, MapPinned } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { studentTier, TIER_INFO } from "@/lib/adaptive";
import { fmtDate, fmtDuration, fmtScore } from "@/lib/utils";
import { PlaceCard } from "@/components/site/PlaceCard";

export const metadata: Metadata = { title: "Nhiệm vụ học tập" };

function statusOf(sub: { status: string; preDoneAt: Date | null; postScore: number | null } | undefined) {
  if (!sub) return { label: "Chưa bắt đầu", cls: "bg-white text-brand-700 ring-brand-200", icon: PlayCircle };
  if (sub.status === "GRADED") return { label: `Đã chấm: ${fmtScore(sub.postScore)} điểm`, cls: "bg-green-50 text-green-700 ring-green-200", icon: CheckCircle2 };
  if (sub.status === "SUBMITTED") return { label: "Đã nộp – chờ thầy cô chấm", cls: "bg-gold-300/30 text-[#6b4e00] ring-gold-400/60", icon: Hourglass };
  if (sub.preDoneAt) return { label: "Đang tham quan & ôn tập", cls: "bg-brand-50 text-brand-700 ring-brand-200", icon: Compass };
  return { label: "Đang làm kiểm tra đầu vào", cls: "bg-brand-50 text-brand-700 ring-brand-200", icon: Clock };
}

export default async function StudentHome() {
  const user = await requireRole("STUDENT");
  const [cls, assignments, tier, practice, visits, time] = await Promise.all([
    user.classId ? db.class.findUnique({ where: { id: user.classId }, select: { name: true, schoolYear: true } }) : null,
    user.classId
      ? db.assignment.findMany({
          where: { classId: user.classId },
          orderBy: [{ isOpen: "desc" }, { dueAt: "asc" }, { createdAt: "desc" }],
          include: {
            teacher: { select: { fullName: true } },
            places: { include: { place: { select: { name: true } } }, orderBy: { order: "asc" } },
            submissions: { where: { studentId: user.id }, select: { status: true, preDoneAt: true, postScore: true } },
            _count: { select: { questions: true } },
          },
        })
      : [],
    studentTier(user.id),
    db.answer.groupBy({ by: ["isCorrect"], where: { studentId: user.id, phase: "PRACTICE" }, _count: true }),
    db.activityEvent.findMany({ where: { userId: user.id, type: "PLACE_VIEW" }, select: { placeId: true }, distinct: ["placeId"] }),
    db.activityEvent.aggregate({ where: { userId: user.id, type: "TIME" }, _sum: { durationSec: true } }),
  ]);
  const visited = new Set(visits.map((v) => v.placeId));
  const suggestions = await db.place.findMany({
    where: { status: "PUBLISHED", id: { notIn: [...visited].filter(Boolean) as string[] } },
    orderBy: [{ featured: "desc" }, { order: "asc" }],
    take: 3,
    include: { _count: { select: { scenes: true } } },
  });
  const pCorrect = practice.find((p) => p.isCorrect)?._count ?? 0;
  const pTotal = practice.reduce((s, p) => s + p._count, 0);
  const info = TIER_INFO[tier.tier];

  return (
    <div className="space-y-8">
      <section className="glass-blue px-5 py-7 sm:px-8">
        <div className="relative grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-center">
          <div>
            <p className="text-sm font-semibold text-white/80">{cls ? `Lớp ${cls.name} · Năm học ${cls.schoolYear}` : "Chưa được xếp lớp"}</p>
            <h1 className="mt-1 text-3xl font-extrabold">
              Xin chào, <span className="text-gold">{user.fullName}</span>!
            </h1>
            <p className="mt-2 text-white/90">Hôm nay em muốn khám phá di sản nào? Hoàn thành nhiệm vụ thầy cô giao để được nhận xét nhé.</p>
          </div>
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/12 p-3 ring-1 ring-white/25">
              <dt className="flex items-center gap-1 text-xs text-white/80">
                <Target className="h-3.5 w-3.5" /> Mức năng lực
              </dt>
              <dd className="mt-1 text-xl font-extrabold text-gold-400">{tier.count ? info.label : "Chưa xếp"}</dd>
              <dd className="text-xs text-white/75">{tier.count ? `${Math.round(tier.percent ?? 0)}% đúng (10 câu gần nhất)` : "Làm thử thách để xếp mức"}</dd>
            </div>
            <div className="rounded-2xl bg-white/12 p-3 ring-1 ring-white/25">
              <dt className="flex items-center gap-1 text-xs text-white/80">
                <Brain className="h-3.5 w-3.5" /> Thử thách
              </dt>
              <dd className="mt-1 text-xl font-extrabold text-gold-400">
                {pCorrect}/{pTotal}
              </dd>
              <dd className="text-xs text-white/75">câu trả lời đúng</dd>
            </div>
            <div className="rounded-2xl bg-white/12 p-3 ring-1 ring-white/25">
              <dt className="flex items-center gap-1 text-xs text-white/80">
                <MapPinned className="h-3.5 w-3.5" /> Đã tham quan
              </dt>
              <dd className="mt-1 text-xl font-extrabold text-gold-400">{visited.size}</dd>
              <dd className="text-xs text-white/75">địa điểm</dd>
            </div>
            <div className="rounded-2xl bg-white/12 p-3 ring-1 ring-white/25">
              <dt className="flex items-center gap-1 text-xs text-white/80">
                <Clock className="h-3.5 w-3.5" /> Thời gian học
              </dt>
              <dd className="mt-1 text-xl font-extrabold text-gold-400">{fmtDuration(time._sum.durationSec ?? 0)}</dd>
              <dd className="text-xs text-white/75">trên website</dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="nhiem-vu" className="space-y-4">
        <h2 id="nhiem-vu" className="section-bar text-xl sm:text-2xl">
          Nhiệm vụ học tập
        </h2>
        {assignments.length === 0 ? (
          <div className="glass p-6 text-center text-brand-900/75">
            Chưa có nhiệm vụ nào. Trong lúc chờ thầy cô giao bài, em hãy{" "}
            <Link href="/kham-pha" className="font-bold text-brand-600 underline">
              khám phá di sản 360°
            </Link>{" "}
            hoặc làm{" "}
            <Link href="/hoc-tap/thu-thach" className="font-bold text-brand-600 underline">
              thử thách tri thức
            </Link>
            .
          </div>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {assignments.map((a) => {
              const st = statusOf(a.submissions[0]);
              const overdue = a.dueAt && a.dueAt < new Date() && !a.submissions[0]?.status.match(/SUBMITTED|GRADED/);
              return (
                <li key={a.id}>
                  <Link href={`/hoc-tap/nhiem-vu/${a.id}`} className="glass tile-3d flex h-full flex-col gap-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-lg font-extrabold leading-snug text-brand-800">{a.title}</h3>
                      {!a.isOpen && <span className="chip shrink-0">Đã đóng</span>}
                    </div>
                    <p className="text-sm text-brand-900/75">
                      {a.places.map((p) => p.place.name).join(" · ") || "Không gắn địa điểm"} · {a._count.questions} câu hỏi
                    </p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ring-1 ${st.cls}`}>
                        <st.icon className="h-4 w-4" /> {st.label}
                      </span>
                      {a.dueAt && (
                        <span className={`inline-flex items-center gap-1 ${overdue ? "font-bold text-red-600" : "text-brand-900/70"}`}>
                          <CalendarClock className="h-4 w-4" /> Hạn {fmtDate(a.dueAt, true)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-brand-900/60">Giáo viên: {a.teacher.fullName}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {suggestions.length > 0 && (
        <section aria-labelledby="goi-y" className="space-y-4">
          <h2 id="goi-y" className="section-bar text-xl sm:text-2xl">
            <Sparkles className="mr-2 inline h-6 w-6" />
            Gợi ý khám phá cho em
          </h2>
          <p className="text-sm text-brand-900/75">
            Mức <strong>{info.label}</strong>: {info.advice}.
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.map((p) => (
              <PlaceCard key={p.id} p={{ ...p, sceneCount: p._count.scenes }} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
