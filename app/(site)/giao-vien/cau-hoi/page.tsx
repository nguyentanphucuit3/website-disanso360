import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Eye, EyeOff, Pencil, Plus, Search } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { LEVEL_LABEL, SUBJECTS } from "@/lib/constants";
import { cn, needsFigure } from "@/lib/utils";
import { toggleQuestion } from "@/app/actions/teacher";

export const metadata: Metadata = { title: "Ngân hàng câu hỏi" };

const PER = 30;
type SP = { q?: string; lop?: string; muc?: string; loai?: string; "dia-diem"?: string; cua?: string; trang?: string; an?: string };

export default async function QuestionBank({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireRole("TEACHER");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.trang) || 1);
  const where: Prisma.QuestionWhereInput = {
    isActive: sp.an === "1" ? false : true,
    ...(sp.q ? { text: { contains: sp.q, mode: "insensitive" } } : {}),
    ...(sp.lop ? { grade: Number(sp.lop) } : {}),
    ...(sp.muc && sp.muc in LEVEL_LABEL ? { level: sp.muc as keyof typeof LEVEL_LABEL } : {}),
    ...(sp.loai === "MCQ" || sp.loai === "ESSAY" ? { type: sp.loai } : {}),
    ...(sp["dia-diem"] ? { placeId: sp["dia-diem"] } : {}),
    ...(sp.cua === "toi" ? { createdById: user.id } : {}),
  };
  const [places, total, list] = await Promise.all([
    db.place.findMany({ orderBy: [{ featured: "desc" }, { order: "asc" }], select: { id: true, name: true } }),
    db.question.count({ where }),
    db.question.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: (page - 1) * PER,
      take: PER,
      include: { place: { select: { name: true } }, createdBy: { select: { fullName: true } }, _count: { select: { assignments: true } } },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const link = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, trang: undefined, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/giao-vien/cau-hoi${p.size ? `?${p}` : ""}`;
  };
  const canEdit = (createdById: string | null) => user.role === "ADMIN" || createdById === user.id;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-bar text-2xl">Ngân hàng câu hỏi</h1>
        <Link href="/giao-vien/cau-hoi/moi" className="btn btn-gold btn-shine">
          <Plus className="h-5 w-5" /> Thêm câu hỏi
        </Link>
      </div>

      <form className="glass grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6" role="search">
        <label className="relative lg:col-span-2">
          <span className="sr-only">Tìm theo nội dung</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-400" />
          <input name="q" defaultValue={sp.q} placeholder="Tìm theo nội dung…" className="input pl-9" />
        </label>
        <select name="dia-diem" defaultValue={sp["dia-diem"] ?? ""} aria-label="Địa điểm" className="input">
          <option value="">Mọi địa điểm</option>
          {places.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select name="lop" defaultValue={sp.lop ?? ""} aria-label="Lớp" className="input">
          <option value="">Mọi lớp</option>
          {[6, 7, 8, 9].map((g) => (
            <option key={g} value={g}>
              Lớp {g}
            </option>
          ))}
        </select>
        <select name="muc" defaultValue={sp.muc ?? ""} aria-label="Mức độ" className="input">
          <option value="">Mọi mức độ</option>
          {Object.entries(LEVEL_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select name="loai" defaultValue={sp.loai ?? ""} aria-label="Loại" className="input">
          <option value="">Mọi loại</option>
          <option value="MCQ">Trắc nghiệm</option>
          <option value="ESSAY">Tự luận</option>
        </select>
        <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-brand-900 lg:col-span-6">
          <label className="flex items-center gap-1.5">
            <input type="checkbox" name="cua" value="toi" defaultChecked={sp.cua === "toi"} className="h-4 w-4 accent-brand-600" /> Chỉ câu tôi tạo
          </label>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" name="an" value="1" defaultChecked={sp.an === "1"} className="h-4 w-4 accent-brand-600" /> Xem câu đã ẩn
          </label>
          <button className="btn btn-primary btn-sm ml-auto">Lọc</button>
          <Link href="/giao-vien/cau-hoi" className="text-brand-600 hover:underline">
            Xoá lọc
          </Link>
        </div>
      </form>

      <p className="text-sm text-brand-900/70">{total} câu hỏi</p>

      <ul className="space-y-3">
        {list.map((q) => (
          <li key={q.id} className={cn("glass p-4", !q.isActive && "opacity-70")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-brand-950">{q.text}</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  <span className="chip">{q.type === "ESSAY" ? "Tự luận" : "Trắc nghiệm"}</span>
                  <span className="chip">{LEVEL_LABEL[q.level]}</span>
                  {q.grade && <span className="chip">Lớp {q.grade}</span>}
                  {q.subject && <span className="chip">{SUBJECTS[q.subject] ?? q.subject}</span>}
                  {q.place && <span className="chip">{q.place.name}</span>}
                  {needsFigure(q.text) && <span className="chip bg-orange-50 text-orange-700">Cần sách (bảng/hình)</span>}
                  <span className="chip bg-white/70 text-brand-900/70">{q.createdBy ? `GV ${q.createdBy.fullName}` : "Từ tài liệu GDĐP"}</span>
                  {q._count.assignments > 0 && <span className="chip bg-white/70 text-brand-900/70">Dùng trong {q._count.assignments} nhiệm vụ</span>}
                </div>
              </div>
              {canEdit(q.createdById) && (
                <div className="flex shrink-0 items-center gap-2">
                  <Link href={`/giao-vien/cau-hoi/${q.id}`} className="btn btn-ghost btn-sm">
                    <Pencil className="h-4 w-4" /> Sửa
                  </Link>
                  <form action={toggleQuestion.bind(null, q.id)}>
                    <button className="btn btn-ghost btn-sm" title={q.isActive ? "Ẩn khỏi ngân hàng và thử thách" : "Hiện lại"}>
                      {q.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />} {q.isActive ? "Ẩn" : "Hiện"}
                    </button>
                  </form>
                </div>
              )}
            </div>
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer font-semibold text-brand-600">Xem đáp án</summary>
              {q.type === "MCQ" ? (
                <ol className="mt-2 space-y-0.5">
                  {q.options.map((o, i) => (
                    <li key={i} className={cn(i === q.answerIndex && "font-bold text-green-700")}>
                      {"ABCDEF"[i]}. {o} {i === q.answerIndex && "✓"}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 whitespace-pre-line">{q.rubric || "Chưa có hướng dẫn chấm."}</p>
              )}
              {q.explanation && <p className="mt-2 text-brand-900/80">💡 {q.explanation}</p>}
              {q.source && <p className="mt-1 text-xs text-brand-900/60">Nguồn: {q.source}</p>}
            </details>
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-center gap-2">
          {page > 1 && (
            <Link href={link({ trang: String(page - 1) })} className="btn btn-ghost btn-sm">
              ← Trước
            </Link>
          )}
          <span className="text-sm font-semibold text-brand-900">
            Trang {page}/{pages}
          </span>
          {page < pages && (
            <Link href={link({ trang: String(page + 1) })} className="btn btn-ghost btn-sm">
              Sau →
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
