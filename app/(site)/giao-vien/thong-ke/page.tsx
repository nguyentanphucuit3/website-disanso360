import type { Metadata } from "next";
import Link from "next/link";
import { Bot, Clock, Download, LogIn, MapPinned, TrendingUp } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole, teacherClassIds } from "@/lib/auth";
import { classReport } from "@/lib/teacher";
import { groupFeedback } from "@/lib/ai";
import { SURVEY_QUESTIONS } from "@/lib/constants";
import { cn, fmtDuration, fmtPercent, fmtScore } from "@/lib/utils";
import { ScoreChartLazy } from "@/components/learn/ScoreChartLazy";
import { MeterList } from "@/components/learn/MeterList";

export const metadata: Metadata = { title: "Thống kê lớp" };

export default async function ClassStats({ searchParams }: { searchParams: Promise<{ lop?: string }> }) {
  const user = await requireRole("TEACHER");
  const { lop } = await searchParams;
  const classIds = await teacherClassIds(user);
  const classes = await db.class.findMany({ where: { id: { in: classIds } }, orderBy: [{ grade: "asc" }, { name: "asc" }], select: { id: true, name: true } });
  const current = classes.find((c) => c.id === lop) ?? classes[0];

  if (!current) return <p className="glass p-6 text-center">Thầy cô chưa được phân công lớp nào.</p>;
  const r = (await classReport(current.id))!;
  const t = r.totals;
  const chartRows = r.perAssignment
    .filter((a) => a.submitted > 0)
    .map((a) => ({ name: a.title, pre: a.avgPre, post: a.avgPost, pending: a.avgPost === null }));
  const feedback = groupFeedback(r.survey.comments.map((c) => c.text));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-bar text-2xl">Thống kê lớp {current.name}</h1>
        <a href={`/api/export/lop/${current.id}`} className="btn btn-gold btn-sm">
          <Download className="h-4 w-4" /> Xuất Excel
        </a>
      </div>

      <nav aria-label="Chọn lớp" className="flex flex-wrap gap-2">
        {classes.map((c) => (
          <Link
            key={c.id}
            href={`/giao-vien/thong-ke?lop=${c.id}`}
            aria-current={c.id === current.id ? "page" : undefined}
            className={cn("chip px-3 py-1 text-sm", c.id === current.id && "bg-brand-600 text-white")}
          >
            Lớp {c.name}
          </Link>
        ))}
      </nav>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: LogIn, label: "Học sinh đã đăng nhập", value: `${t.loggedIn}/${t.students}`, sub: "tài khoản đang hoạt động" },
          {
            icon: TrendingUp,
            label: "Điểm TB trước → sau",
            value: `${fmtScore(t.avgPre)} → ${fmtScore(t.avgPost)}`,
            sub: t.gain === null ? "chưa đủ dữ liệu so sánh" : `tiến bộ ${t.gain >= 0 ? "+" : ""}${fmtScore(t.gain)} điểm`,
          },
          { icon: Clock, label: "Thời gian học TB", value: fmtDuration(t.avgTimeSec), sub: `${fmtScore(t.avgPlaces)} địa điểm/học sinh` },
          { icon: Bot, label: "Sử dụng Trợ lý AI", value: `${t.aiAsks} câu hỏi`, sub: `${t.aiUsers}/${t.students} học sinh đã dùng` },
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

      <section aria-labelledby="truoc-sau" className="glass p-5 sm:p-6">
        <h2 id="truoc-sau" className="text-lg font-extrabold text-brand-800">
          Điểm trung bình trước và sau trải nghiệm
        </h2>
        <p className="mb-3 text-sm text-brand-900/70">Thang 10, theo từng nhiệm vụ. Điểm sau chỉ tính bài đã chấm xong.</p>
        {chartRows.length ? <ScoreChartLazy rows={chartRows} /> : <p className="rounded-2xl bg-white/70 p-6 text-center text-brand-900/70">Chưa có bài nộp.</p>}
        {r.perAssignment.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <table className="table min-w-[720px]">
              <thead>
                <tr>
                  <th scope="col">Nhiệm vụ</th>
                  <th scope="col">Đã nộp</th>
                  <th scope="col">Chờ chấm</th>
                  <th scope="col">TB trước</th>
                  <th scope="col">TB sau</th>
                  <th scope="col">Tiến bộ</th>
                  <th scope="col">Đạt ≥ 5</th>
                </tr>
              </thead>
              <tbody>
                {r.perAssignment.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link href={`/giao-vien/nhiem-vu/${a.id}`} className="font-semibold text-brand-800 hover:underline">
                        {a.title}
                      </Link>
                      {!a.isOpen && <span className="chip ml-2">Đã đóng</span>}
                    </td>
                    <td className="tabular-nums">
                      {a.submitted}/{t.students}
                    </td>
                    <td className="tabular-nums">{a.waiting || "—"}</td>
                    <td className="tabular-nums">{a.hasPre ? fmtScore(a.avgPre) : "—"}</td>
                    <td className="font-bold tabular-nums">{fmtScore(a.avgPost)}</td>
                    <td className={cn("font-bold tabular-nums", a.gain !== null && (a.gain >= 0 ? "text-green-700" : "text-orange-700"))}>
                      {a.gain === null ? "—" : `${a.gain >= 0 ? "+" : ""}${fmtScore(a.gain)}`}
                    </td>
                    <td className="tabular-nums">{fmtPercent(a.passRate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="muc-do" className="glass p-5 sm:p-6">
          <h2 id="muc-do" className="mb-1 text-lg font-extrabold text-brand-800">
            Tỉ lệ trả lời đúng theo mức độ
          </h2>
          <p className="mb-4 text-sm text-brand-900/70">Gộp mọi câu trắc nghiệm của lớp (đầu vào, bài sau, thử thách).</p>
          <MeterList
            rows={r.byLevel.filter((l) => l.total).map((l) => ({ label: l.label, percent: l.percent, detail: `${l.right}/${l.total} lượt` }))}
            empty="Chưa có câu trả lời nào."
          />
        </section>
        <section aria-labelledby="phan-hoa" className="glass p-5 sm:p-6">
          <h2 id="phan-hoa" className="mb-1 text-lg font-extrabold text-brand-800">
            Phân hoá năng lực (học tập thích ứng)
          </h2>
          <p className="mb-4 text-sm text-brand-900/70">Theo 10 câu trả lời gần nhất của mỗi em: dưới 50% Cơ bản, 50–79% Củng cố, từ 80% Nâng cao.</p>
          <MeterList
            rows={t.tiers.map((x) => ({ label: x.label, percent: t.students ? (x.count / t.students) * 100 : 0, detail: `${x.count} học sinh` }))}
            empty="Lớp chưa có học sinh."
          />
        </section>
      </div>

      <section aria-labelledby="khao-sat" className="glass p-5 sm:p-6">
        <h2 id="khao-sat" className="mb-1 text-lg font-extrabold text-brand-800">
          Khảo sát mức độ hài lòng ({r.survey.count} phiếu)
        </h2>
        <p className="mb-4 text-sm text-brand-900/70">Điểm trung bình thang 1–5 (1: hoàn toàn không đồng ý, 5: hoàn toàn đồng ý).</p>
        {r.survey.count ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <MeterList
              rows={SURVEY_QUESTIONS.map((q, i) => ({ label: q, percent: ((r.survey.means[i] ?? 0) / 5) * 100, detail: `${fmtScore(r.survey.means[i])}/5` }))}
              empty=""
            />
            <div>
              <h3 className="mb-2 font-bold text-brand-800">Ý kiến của học sinh (AI tự phân nhóm)</h3>
              {feedback.length === 0 ? (
                <p className="text-sm text-brand-900/70">Chưa có góp ý bằng lời.</p>
              ) : (
                <ul className="space-y-3">
                  {feedback.map((g) => (
                    <li key={g.name}>
                      <p className="text-sm font-bold text-brand-700">
                        {g.name} ({g.items.length})
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-brand-950">
                        {g.items.slice(0, 5).map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-brand-900/70">Chưa có học sinh nào làm khảo sát.</p>
        )}
      </section>

      <section aria-labelledby="hoc-sinh" className="glass overflow-x-auto p-2">
        <h2 id="hoc-sinh" className="px-3 pb-2 pt-3 text-lg font-extrabold text-brand-800">
          Chi tiết từng học sinh
        </h2>
        <table className="table min-w-[900px]">
          <thead>
            <tr>
              <th scope="col">Học sinh</th>
              <th scope="col">Mức</th>
              <th scope="col">Thử thách đúng</th>
              <th scope="col">Bài đã nộp</th>
              <th scope="col">TB trước</th>
              <th scope="col">TB sau</th>
              <th scope="col">Địa điểm</th>
              <th scope="col">Thời gian</th>
              <th scope="col">Hỏi AI</th>
            </tr>
          </thead>
          <tbody>
            {r.rows
              .filter((s) => s.isActive)
              .map((s) => (
                <tr key={s.id}>
                  <th scope="row" className="!bg-transparent font-semibold text-brand-950">
                    {s.fullName}
                    {!s.lastLoginAt && <span className="block text-xs font-normal text-orange-700">chưa đăng nhập</span>}
                  </th>
                  <td>{s.tier}</td>
                  <td className="tabular-nums">{s.practiceTotal ? `${s.practiceRight}/${s.practiceTotal}` : "—"}</td>
                  <td className="tabular-nums">{s.submitted}</td>
                  <td className="tabular-nums">{fmtScore(s.avgPre)}</td>
                  <td className="font-bold tabular-nums">{fmtScore(s.avgPost)}</td>
                  <td className="tabular-nums">{s.places}</td>
                  <td className="tabular-nums">{fmtDuration(s.timeSec)}</td>
                  <td className="tabular-nums">{s.aiAsks}</td>
                </tr>
              ))}
          </tbody>
        </table>
        <p className="px-3 pb-3 pt-2 text-xs text-brand-900/60">
          <MapPinned className="mr-1 inline h-3.5 w-3.5" />
          Thời gian và địa điểm chỉ ghi nhận khi học sinh đã đăng nhập.
        </p>
      </section>
    </div>
  );
}
