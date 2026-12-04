import type { Metadata } from "next";
import Link from "next/link";
import { Download, Search } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { loadSummaries, NO_CLASS, parseFilter } from "@/lib/student-results";
import { cn, fmtDate, fmtPercent, fmtScore } from "@/lib/utils";

export const metadata: Metadata = { title: "Kết quả học sinh" };

type SP = { q?: string; lop?: string; loc?: string };

export default async function StudentResults({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN");
  const f = parseFilter(await searchParams);
  const { classes, rows, capped } = await loadSummaries(f);

  const practiced = rows.filter((r) => r.practiceTotal > 0);
  const total = practiced.reduce((s, r) => s + r.practiceTotal, 0);
  const right = practiced.reduce((s, r) => s + r.practiceRight, 0);
  const query = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]);
  const stats = [
    { label: "Học sinh", value: rows.length.toLocaleString("vi-VN") },
    { label: "Đã làm thử thách", value: practiced.length.toLocaleString("vi-VN") },
    { label: "Câu đã trả lời", value: total.toLocaleString("vi-VN") },
    { label: "Tỉ lệ đúng", value: total ? fmtPercent((right / total) * 100) : "—" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-bar text-2xl">Kết quả học sinh</h1>
        <a href={`/api/export/ket-qua${query.size ? `?${query}` : ""}`} className="btn btn-gold btn-sm">
          <Download className="h-4 w-4" /> Xuất Excel
        </a>
      </div>
      <p className="max-w-3xl text-sm text-brand-900/75">
        Học sinh nhập họ tên và lớp ở trang Vào học hoặc ngay trong ô Thử thách khám phá. Cùng họ tên và lớp thì kết quả được cộng dồn vào một
        hồ sơ. Bấm vào tên để xem từng câu, sửa tên viết sai hoặc xoá kết quả.
      </p>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label} className="glass p-4">
            <p className="text-xs font-semibold text-brand-900/65">{s.label}</p>
            <p className="text-2xl font-extrabold text-brand-800">{s.value}</p>
          </li>
        ))}
      </ul>

      <form className="glass flex flex-wrap items-center gap-2 p-3" role="search">
        <label className="relative min-w-52 flex-1">
          <span className="sr-only">Tìm theo họ tên</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-400" />
          <input name="q" defaultValue={f.q} placeholder="Tìm họ tên học sinh…" className="input pl-9" />
        </label>
        <select name="lop" defaultValue={f.lop} aria-label="Lớp" className="input w-auto">
          <option value="">Mọi lớp</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              Lớp {c.label}
            </option>
          ))}
          <option value={NO_CLASS}>Chưa có lớp</option>
        </select>
        <select name="loc" defaultValue={f.loc} aria-label="Hiển thị" className="input w-auto">
          <option value="">Mọi học sinh</option>
          <option value="da-lam">Đã làm bài</option>
          <option value="nhap-ten">Vào bằng họ tên</option>
        </select>
        <button className="btn btn-primary btn-sm">Lọc</button>
        {query.size > 0 && (
          <Link href="/quan-tri/ket-qua" className="text-sm font-semibold text-brand-600 hover:underline">
            Bỏ lọc
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <p className="glass p-6 text-center text-brand-900/75">Chưa có học sinh nào khớp bộ lọc.</p>
      ) : (
        <div className="glass overflow-x-auto p-2">
          <table className="table min-w-[760px]">
            <thead>
              <tr>
                <th scope="col">Họ và tên</th>
                <th scope="col">Lớp</th>
                <th scope="col">Thử thách khám phá</th>
                <th scope="col">Nhiệm vụ đã nộp</th>
                <th scope="col">Hoạt động gần nhất</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const pct = r.practiceTotal ? (r.practiceRight / r.practiceTotal) * 100 : null;
                return (
                  <tr key={r.id} className={cn(!r.isActive && "opacity-55")}>
                    <td>
                      <Link href={`/quan-tri/ket-qua/${r.id}`} className="font-semibold text-brand-800 hover:underline">
                        {r.fullName}
                      </Link>
                      {r.nameOnly && <span className="chip ml-2 bg-brand-50 text-brand-700">Nhập tên</span>}
                      {!r.isActive && <span className="chip ml-2 bg-slate-100 text-slate-600">Đã khoá</span>}
                    </td>
                    <td>{r.className ?? "—"}</td>
                    <td>
                      {pct === null ? (
                        <span className="text-brand-900/55">Chưa làm</span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <span className="font-semibold">
                            {r.practiceRight}/{r.practiceTotal} câu đúng
                          </span>
                          <span
                            className={cn(
                              "chip",
                              pct >= 80 ? "bg-green-50 text-green-700" : pct >= 50 ? "bg-gold-300/30 text-[#6b4e00]" : "bg-orange-50 text-orange-700",
                            )}
                          >
                            {fmtPercent(pct)}
                          </span>
                        </span>
                      )}
                    </td>
                    <td>
                      {r.submitted ? (
                        <>
                          {r.submitted} bài{r.avgScore !== null && <span className="text-brand-900/70"> · điểm TB {fmtScore(r.avgScore)}</span>}
                        </>
                      ) : (
                        <span className="text-brand-900/55">—</span>
                      )}
                    </td>
                    <td className="text-brand-900/70">{r.lastActive ? fmtDate(r.lastActive, true) : "Chưa hoạt động"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {capped && <p className="text-sm text-brand-900/70">Chỉ hiện 2.000 học sinh đầu tiên: hãy lọc theo lớp hoặc tìm theo tên.</p>}
    </div>
  );
}
