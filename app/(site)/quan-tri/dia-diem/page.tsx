import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Eye, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { PLACE_KINDS } from "@/lib/constants";

export const metadata: Metadata = { title: "Địa điểm & ảnh 360°" };

export default async function AdminPlaces() {
  await requireRole("ADMIN");
  const places = await db.place.findMany({
    orderBy: [{ order: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { scenes: true, media: true, questions: true, knowledge: true } },
      scenes: { select: { _count: { select: { hotspots: true } } } },
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-bar text-2xl">Địa điểm & ảnh 360°</h1>
        <Link href="/quan-tri/dia-diem/moi" className="btn btn-gold">
          <Plus className="h-4 w-4" /> Thêm địa điểm
        </Link>
      </div>
      <div className="glass overflow-x-auto p-2">
        <table className="table min-w-[820px]">
          <thead>
            <tr>
              <th scope="col">Địa điểm</th>
              <th scope="col">Loại</th>
              <th scope="col">Cảnh 360°</th>
              <th scope="col">Điểm tương tác</th>
              <th scope="col">Ảnh</th>
              <th scope="col">Câu hỏi</th>
              <th scope="col">Tri thức AI</th>
              <th scope="col">Trạng thái</th>
              <th scope="col">
                <span className="sr-only">Xem</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {places.map((p) => {
              const hotspots = p.scenes.reduce((n, s) => n + s._count.hotspots, 0);
              return (
                <tr key={p.id}>
                  <td>
                    <Link href={`/quan-tri/dia-diem/${p.id}`} className="flex items-center gap-3 font-semibold text-brand-800 hover:underline">
                      <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-brand-100">
                        {p.coverImage && <Image src={p.coverImage} alt="" fill sizes="56px" className="object-cover" />}
                      </span>
                      {p.name}
                    </Link>
                  </td>
                  <td>{PLACE_KINDS[p.kind] ?? p.kind}</td>
                  <td className={p._count.scenes ? "" : "font-semibold text-orange-700"}>{p._count.scenes}</td>
                  <td>{hotspots}</td>
                  <td>{p._count.media}</td>
                  <td className={p._count.questions ? "" : "font-semibold text-orange-700"}>{p._count.questions}</td>
                  <td>{p._count.knowledge}</td>
                  <td>
                    {p.status === "PUBLISHED" ? (
                      <span className="chip bg-green-50 text-green-800">Đang hiển thị</span>
                    ) : (
                      <span className="chip bg-slate-100 text-slate-700">Bản nháp</span>
                    )}
                    {p.featured && <span className="chip ml-1 bg-gold-300/40 text-[#6b4e00]">Nổi bật</span>}
                  </td>
                  <td>
                    <Link href={`/kham-pha/${p.slug}`} className="btn btn-ghost btn-sm" aria-label={`Xem trang ${p.name}`}>
                      <Eye className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-brand-900/65">Số màu cam: địa điểm chưa có cảnh 360° hoặc chưa có câu hỏi – nên bổ sung trước khi giao nhiệm vụ.</p>
    </div>
  );
}
