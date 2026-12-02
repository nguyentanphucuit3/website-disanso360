import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { HotspotEditorLazy } from "@/components/admin/HotspotEditorLazy";
import type { TourHotspot } from "@/components/tour/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Điểm tương tác" };

export default async function SceneHotspots({ params }: { params: Promise<{ id: string; sceneId: string }> }) {
  await requireRole("ADMIN");
  const { id, sceneId } = await params;
  const place = await db.place.findUnique({
    where: { id },
    select: { id: true, name: true, slug: true, scenes: { orderBy: [{ order: "asc" }, { id: "asc" }], select: { id: true, title: true } } },
  });
  const scene = await db.scene.findFirst({ where: { id: sceneId, placeId: id }, include: { hotspots: { orderBy: { title: "asc" } } } });
  if (!place || !scene) notFound();

  const hotspots: TourHotspot[] = scene.hotspots.map((h) => ({
    id: h.id,
    type: h.type,
    yaw: h.yaw,
    pitch: h.pitch,
    title: h.title,
    content: h.content,
    imageUrl: h.imageUrl,
    audioUrl: h.audioUrl,
    videoUrl: h.videoUrl,
    targetSceneId: h.targetSceneId,
  }));

  return (
    <div className="space-y-4">
      <Link href={`/quan-tri/dia-diem/${place.id}`} className="text-sm font-bold text-brand-600 hover:underline">
        ← {place.name}
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-bar text-2xl">Điểm tương tác: {scene.title}</h1>
        <Link href={`/kham-pha/${place.slug}?canh=${scene.id}`} className="btn btn-ghost btn-sm">
          <Eye className="h-4 w-4" /> Xem như học sinh
        </Link>
      </header>
      {place.scenes.length > 1 && (
        <nav aria-label="Chuyển sang cảnh khác" className="flex flex-wrap gap-2">
          {place.scenes.map((s, i) => (
            <Link
              key={s.id}
              href={`/quan-tri/dia-diem/${place.id}/canh/${s.id}`}
              aria-current={s.id === scene.id ? "page" : undefined}
              className={cn("chip", s.id === scene.id ? "bg-brand-600 text-white" : "hover:bg-white")}
            >
              {i + 1}. {s.title}
            </Link>
          ))}
        </nav>
      )}
      <HotspotEditorLazy
        key={scene.id}
        scene={{ id: scene.id, title: scene.title, panoramaUrl: scene.panoramaUrl, haov: scene.haov, vaov: scene.vaov, defaultYaw: scene.defaultYaw, defaultPitch: scene.defaultPitch }}
        hotspots={hotspots}
        otherScenes={place.scenes.filter((s) => s.id !== scene.id)}
        folder={`diem-tuong-tac/${place.slug}`}
      />
    </div>
  );
}
