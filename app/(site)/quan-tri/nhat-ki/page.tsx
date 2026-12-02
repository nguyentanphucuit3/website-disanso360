import type { Metadata } from "next";
import Link from "next/link";
import { Bot, DatabaseBackup, Download, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { daysAgo, fmtDate } from "@/lib/utils";
import { AUDIT_LABEL } from "@/lib/constants";

export const metadata: Metadata = { title: "Nhật kí & sao lưu" };

const PER = 50;
const EVENT_LABEL: Record<string, string> = {
  PLACE_VIEW: "Xem địa điểm",
  SCENE_VIEW: "Xem cảnh 360°",
  HOTSPOT_OPEN: "Mở điểm tương tác",
  AI_ASK: "Hỏi Trợ lý AI",
  HINT: "Xin gợi ý",
  NARRATION: "Nghe thuyết minh",
  TIME: "Phiên học (thời gian)",
};

export default async function AdminLog({ searchParams }: { searchParams: Promise<{ trang?: string }> }) {
  await requireRole("ADMIN");
  const page = Math.max(1, Number((await searchParams).trang) || 1);
  const month = daysAgo(30);
  const [events, timeSum, unanswered, total, logs] = await Promise.all([
    db.activityEvent.groupBy({ by: ["type"], where: { createdAt: { gte: month } }, _count: true }),
    db.activityEvent.aggregate({ where: { type: "TIME", createdAt: { gte: month } }, _sum: { durationSec: true } }),
    db.activityEvent.findMany({
      where: { type: "AI_ASK", createdAt: { gte: month }, meta: { path: ["mode"], equals: "notfound" } },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, meta: true, createdAt: true, placeId: true },
    }),
    db.auditLog.count(),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { user: { select: { fullName: true } } } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const hours = Math.round(((timeSum._sum.durationSec ?? 0) / 3600) * 10) / 10;

  return (
    <div className="space-y-6">
      <h1 className="section-bar text-2xl">Nhật kí & sao lưu</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="sao-luu" className="glass-blue p-5 sm:p-6">
          <div className="relative space-y-3">
            <DatabaseBackup className="h-8 w-8 text-gold-400" />
            <h2 id="sao-luu" className="text-xl font-extrabold">
              Sao lưu dữ liệu
            </h2>
            <p className="text-sm text-white/90">
              Tải toàn bộ dữ liệu (lớp, tài khoản, địa điểm, câu hỏi, nhiệm vụ, bài làm, khảo sát, hoạt động học tập) thành một tệp JSON. Tệp không chứa mật khẩu; ảnh được lưu dạng đường dẫn. Nên sao lưu mỗi tuần và trước buổi báo cáo.
            </p>
            <a href="/api/export/sao-luu" className="btn btn-gold btn-sm">
              <Download className="h-4 w-4" /> Tải bản sao lưu
            </a>
          </div>
        </section>

        <section aria-labelledby="hoat-dong" className="glass p-5 sm:p-6">
          <h2 id="hoat-dong" className="mb-3 text-lg font-extrabold text-brand-800">
            Hoạt động học tập 30 ngày qua
          </h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {Object.entries(EVENT_LABEL).map(([k, v]) => (
              <div key={k} className="rounded-xl bg-white/70 p-3">
                <dt className="text-brand-900/70">{v}</dt>
                <dd className="text-xl font-extrabold text-brand-800">{k === "TIME" ? `${hours} giờ` : (events.find((e) => e.type === k)?._count ?? 0)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section aria-labelledby="ai-chua-tra-loi" className="glass p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="ai-chua-tra-loi" className="flex items-center gap-2 text-lg font-extrabold text-brand-800">
            <Bot className="h-5 w-5" /> Câu hỏi Trợ lý AI chưa trả lời được ({unanswered.length})
          </h2>
          <Link href="/quan-tri/tri-thuc/moi" className="btn btn-gold btn-sm">
            <Plus className="h-4 w-4" /> Bổ sung tri thức
          </Link>
        </div>
        {unanswered.length ? (
          <ul className="divide-y divide-brand-100 text-sm">
            {unanswered.map((u) => (
              <li key={u.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span className="text-brand-950">“{String((u.meta as { q?: string } | null)?.q ?? "")}”</span>
                <span className="text-brand-900/60">{fmtDate(u.createdAt, true)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-brand-900/70">Trợ lý AI đã trả lời được mọi câu hỏi trong 30 ngày qua.</p>
        )}
      </section>

      <section aria-labelledby="nhat-ki-qt" className="glass p-5 sm:p-6">
        <h2 id="nhat-ki-qt" className="mb-3 text-lg font-extrabold text-brand-800">
          Nhật kí thao tác ({total})
        </h2>
        <div className="overflow-x-auto">
          <table className="table min-w-[640px] text-sm">
            <thead>
              <tr>
                <th scope="col">Thời gian</th>
                <th scope="col">Người thực hiện</th>
                <th scope="col">Thao tác</th>
                <th scope="col">Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap text-brand-900/70">{fmtDate(l.createdAt, true)}</td>
                  <td className="font-semibold">{l.user?.fullName ?? "Hệ thống"}</td>
                  <td>{AUDIT_LABEL[l.action] ?? l.action.replace(/-/g, " ")}</td>
                  <td className="max-w-80 truncate font-mono text-xs text-brand-900/70">{l.detail ? JSON.stringify(l.detail) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <nav aria-label="Phân trang" className="mt-3 flex items-center justify-center gap-2">
            {page > 1 && (
              <Link href={`/quan-tri/nhat-ki?trang=${page - 1}`} className="btn btn-ghost btn-sm">
                ← Trước
              </Link>
            )}
            <span className="text-sm font-semibold">
              Trang {page}/{pages}
            </span>
            {page < pages && (
              <Link href={`/quan-tri/nhat-ki?trang=${page + 1}`} className="btn btn-ghost btn-sm">
                Sau →
              </Link>
            )}
          </nav>
        )}
      </section>
    </div>
  );
}
