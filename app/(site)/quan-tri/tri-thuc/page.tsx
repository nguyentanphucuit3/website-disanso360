import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Plus, Search, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { deleteKnowledge } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/site/ConfirmButton";

export const metadata: Metadata = { title: "Tri thức cho Trợ lý AI" };

const PER = 30;
type SP = { q?: string; "dia-diem"?: string; lop?: string; trang?: string };

export default async function Knowledge({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.trang) || 1);
  const grade = Number(sp.lop);
  const where: Prisma.KnowledgeChunkWhereInput = {
    ...(sp["dia-diem"] === "khong" ? { placeId: null } : sp["dia-diem"] ? { placeId: sp["dia-diem"] } : {}),
    ...(grade >= 6 && grade <= 9 ? { grade } : {}),
    ...(sp.q ? { OR: [{ title: { contains: sp.q, mode: "insensitive" } }, { text: { contains: sp.q, mode: "insensitive" } }] } : {}),
  };
  const [places, total, chunks] = await Promise.all([
    db.place.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.knowledgeChunk.count({ where }),
    db.knowledgeChunk.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { place: { select: { name: true } } } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const link = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/quan-tri/tri-thuc${p.size ? `?${p}` : ""}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-bar text-2xl">Tri thức cho Trợ lý AI</h1>
        <Link href={`/quan-tri/tri-thuc/moi${sp["dia-diem"] && sp["dia-diem"] !== "khong" ? `?dia-diem=${sp["dia-diem"]}` : ""}`} className="btn btn-gold">
          <Plus className="h-4 w-4" /> Thêm đoạn tri thức
        </Link>
      </div>
      <p className="max-w-3xl text-brand-900/75">
        Trợ lý AI trả lời học sinh bằng cách tìm trong các đoạn tri thức này (cùng bài giới thiệu và điểm tương tác của các địa điểm). Mỗi đoạn nên ngắn gọn, nói về một ý, ghi rõ nguồn (sách, trang) để học sinh kiểm chứng.
      </p>
      <form className="glass flex flex-wrap items-center gap-2 p-3" role="search">
        <label className="relative min-w-52 flex-1">
          <span className="sr-only">Tìm trong tri thức</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-400" />
          <input name="q" defaultValue={sp.q} placeholder="Tìm tiêu đề hoặc nội dung…" className="input pl-9" />
        </label>
        <select name="dia-diem" defaultValue={sp["dia-diem"] ?? ""} aria-label="Địa điểm" className="input w-auto">
          <option value="">Mọi địa điểm</option>
          <option value="khong">Không gắn địa điểm</option>
          {places.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select name="lop" defaultValue={sp.lop ?? ""} aria-label="Lớp" className="input w-auto">
          <option value="">Mọi lớp</option>
          {[6, 7, 8, 9].map((g) => (
            <option key={g} value={g}>
              Lớp {g}
            </option>
          ))}
        </select>
        <button className="btn btn-primary btn-sm">Lọc</button>
      </form>
      <p className="text-sm text-brand-900/70">{total} đoạn tri thức</p>
      <ul className="space-y-3">
        {chunks.map((k) => (
          <li key={k.id} className="glass flex flex-wrap items-start justify-between gap-3 p-4">
            <div className="min-w-0 flex-1">
              <Link href={`/quan-tri/tri-thuc/${k.id}`} className="font-extrabold text-brand-800 hover:underline">
                {k.title}
              </Link>
              <p className="mt-1 line-clamp-2 text-sm text-brand-900/80">{k.text}</p>
              <p className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                {k.place && <span className="chip">{k.place.name}</span>}
                {k.grade && <span className="chip">Lớp {k.grade}</span>}
                {k.source && <span className="chip bg-white/60">Nguồn: {k.source}</span>}
              </p>
            </div>
            <form action={deleteKnowledge.bind(null, k.id)}>
              <ConfirmButton message={`Xoá đoạn tri thức "${k.title}"?`} className="btn btn-danger btn-sm">
                <Trash2 className="h-4 w-4" /> <span className="sr-only">Xoá {k.title}</span>
              </ConfirmButton>
            </form>
          </li>
        ))}
      </ul>
      {chunks.length === 0 && <p className="glass p-5 text-brand-900/70">Không có đoạn tri thức phù hợp.</p>}
      {pages > 1 && (
        <nav aria-label="Phân trang" className="flex items-center justify-center gap-2">
          {page > 1 && (
            <Link href={link({ trang: String(page - 1) })} className="btn btn-ghost btn-sm">
              ← Trước
            </Link>
          )}
          <span className="text-sm font-semibold">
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
