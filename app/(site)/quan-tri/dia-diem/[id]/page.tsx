import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpenCheck, Brain, Eye, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { deletePlace, savePlace } from "@/app/actions/admin";
import { PlaceForm } from "@/components/admin/PlaceForm";
import { ScenesManager } from "@/components/admin/ScenesManager";
import { GalleryManager } from "@/components/admin/GalleryManager";
import { ConfirmButton } from "@/components/site/ConfirmButton";

export const metadata: Metadata = { title: "Sửa địa điểm" };

export default async function EditPlace({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const p = await db.place.findUnique({
    where: { id },
    include: {
      scenes: { orderBy: [{ order: "asc" }, { id: "asc" }], include: { _count: { select: { hotspots: true } } } },
      media: { where: { kind: "image" }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      _count: { select: { questions: true, knowledge: true, assignments: true } },
    },
  });
  if (!p) notFound();

  return (
    <div className="space-y-6">
      <Link href="/quan-tri/dia-diem" className="text-sm font-bold text-brand-600 hover:underline">
        ← Danh sách địa điểm
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-bar text-2xl">{p.name}</h1>
        <div className="flex flex-wrap gap-2">
          <Link href={`/kham-pha/${p.slug}`} className="btn btn-ghost btn-sm">
            <Eye className="h-4 w-4" /> Xem trang
          </Link>
          <Link href={`/giao-vien/cau-hoi?dia-diem=${p.id}`} className="btn btn-ghost btn-sm">
            <BookOpenCheck className="h-4 w-4" /> {p._count.questions} câu hỏi
          </Link>
          <Link href={`/quan-tri/tri-thuc?dia-diem=${p.id}`} className="btn btn-ghost btn-sm">
            <Brain className="h-4 w-4" /> {p._count.knowledge} đoạn tri thức
          </Link>
        </div>
      </header>

      <PlaceForm
        isNew={false}
        action={savePlace.bind(null, p.id)}
        values={{
          name: p.name,
          slug: p.slug,
          kind: p.kind,
          subjects: p.subjects,
          grades: p.grades,
          area: p.area ?? "",
          address: p.address ?? "",
          lat: p.lat,
          lng: p.lng,
          summary: p.summary,
          description: p.description,
          narration: p.narration ?? "",
          coverImage: p.coverImage ?? "",
          videoUrl: p.videoUrl ?? "",
          status: p.status,
          featured: p.featured,
          order: p.order,
        }}
      />

      <ScenesManager
        placeId={p.id}
        placeSlug={p.slug}
        scenes={p.scenes.map((s) => ({
          id: s.id,
          title: s.title,
          thumbUrl: s.thumbUrl,
          panoramaUrl: s.panoramaUrl,
          haov: s.haov,
          defaultYaw: s.defaultYaw,
          defaultPitch: s.defaultPitch,
          hotspots: s._count.hotspots,
        }))}
      />

      <GalleryManager placeId={p.id} placeSlug={p.slug} media={p.media.map((m) => ({ id: m.id, url: m.url, thumbUrl: m.thumbUrl, title: m.title, caption: m.caption }))} />

      <section aria-labelledby="xoa" className="glass border border-red-200 p-5">
        <h2 id="xoa" className="font-extrabold text-red-700">
          Xoá địa điểm
        </h2>
        <p className="mb-3 text-sm text-brand-900/75">
          Xoá vĩnh viễn địa điểm cùng {p.scenes.length} cảnh 360° và {p.media.length} ảnh. Câu hỏi và tri thức AI vẫn được giữ trong ngân hàng (không còn gắn địa điểm). {p._count.assignments > 0 && `Địa điểm đang có trong ${p._count.assignments} nhiệm vụ. `}
          Có thể chuyển sang “Bản nháp” để ẩn thay vì xoá.
        </p>
        <form action={deletePlace.bind(null, p.id)}>
          <ConfirmButton message={`Xoá vĩnh viễn "${p.name}" cùng toàn bộ cảnh 360° và ảnh? Không hoàn tác được.`} className="btn btn-danger btn-sm">
            <Trash2 className="h-4 w-4" /> Xoá địa điểm
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
