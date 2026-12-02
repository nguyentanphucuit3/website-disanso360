import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ChevronRight, MapPin, ImageIcon, BookOpen, Bot, Orbit } from "lucide-react";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { PLACE_KINDS, SUBJECTS } from "@/lib/constants";
import { PlaceCard } from "@/components/site/PlaceCard";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { TourViewerLazy } from "@/components/tour/TourViewerLazy";
import { Gallery } from "@/components/tour/Gallery";
import { ChallengeBox } from "@/components/tour/ChallengeBox";
import { PlaceTracker } from "@/components/tour/PlaceTracker";

const getPlace = cache(async (slug: string) =>
  db.place.findUnique({
    where: { slug },
    include: {
      scenes: { orderBy: { order: "asc" }, include: { hotspots: true } },
      media: { where: { kind: "image" }, orderBy: { order: "asc" } },
      _count: { select: { questions: { where: { isActive: true, type: "MCQ" } } } },
    },
  }),
);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const place = await getPlace((await params).slug);
  if (!place) return { title: "Không tìm thấy địa điểm" };
  return { title: place.name, description: place.summary };
}

/** Hiển thị mô tả: đoạn văn cách nhau dòng trống, dòng bắt đầu bằng "•" thành danh sách */
function Description({ text }: { text: string }) {
  return (
    <div className="space-y-3 leading-relaxed text-brand-950">
      {text.split(/\n{2,}/).map((block, i) => {
        const lines = block.split("\n");
        const items = lines.filter((l) => l.trim().startsWith("•"));
        if (!items.length) return <p key={i}>{block}</p>;
        const head = lines.filter((l) => !l.trim().startsWith("•")).join(" ");
        return (
          <div key={i}>
            {head && <p className="font-bold text-brand-800">{head}</p>}
            <ul className="mt-2 space-y-1.5">
              {items.map((l, j) => (
                <li key={j} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />
                  <span>{l.replace(/^\s*•\s*/, "")}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

export default async function PlacePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ canh?: string }>;
}) {
  const [{ slug }, { canh }, session] = await Promise.all([params, searchParams, getSession()]);
  const place = await getPlace(slug);
  if (!place || (place.status !== "PUBLISHED" && session?.role !== "ADMIN")) notFound();

  const others = await db.place.findMany({
    where: { status: "PUBLISHED", id: { not: place.id } },
    orderBy: [{ featured: "desc" }, { order: "asc" }],
    take: 3,
    include: { _count: { select: { scenes: true } } },
  });

  const scenes = place.scenes.map((s) => ({
    id: s.id,
    title: s.title,
    panoramaUrl: s.panoramaUrl,
    thumbUrl: s.thumbUrl,
    haov: s.haov,
    vaov: s.vaov,
    defaultYaw: s.defaultYaw,
    defaultPitch: s.defaultPitch,
    hotspots: s.hotspots.map((h) => ({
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
    })),
  }));

  return (
    <div className="space-y-8">
      <PlaceTracker placeId={place.id} />

      <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1 text-sm font-semibold text-brand-700">
        <Link href="/" className="hover:underline">
          Trang chủ
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/kham-pha" className="hover:underline">
          Khám phá 360°
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-brand-900/70">{place.name}</span>
      </nav>

      <header className="space-y-3">
        <h1 className="rounded-3xl bg-gradient-to-r from-brand-800 via-brand-600 to-brand-400 px-5 py-4 text-2xl font-extrabold uppercase tracking-wide text-gold-400 shadow-xl sm:text-3xl">
          {place.name}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {place.area && (
            <span className="chip">
              <MapPin className="h-3.5 w-3.5" /> {place.area}
            </span>
          )}
          <span className="chip">{PLACE_KINDS[place.kind] ?? place.kind}</span>
          {place.subjects.map((s) => (
            <span key={s} className="chip">
              {SUBJECTS[s] ?? s}
            </span>
          ))}
          {place.grades.length > 0 && <span className="chip">Lớp {place.grades.join(", ")}</span>}
        </div>
        <p className="max-w-3xl text-brand-900/85">{place.summary}</p>
      </header>

      {scenes.length ? (
        <TourViewerLazy
          placeId={place.id}
          placeName={place.name}
          narration={place.narration}
          narrationAudio={place.narrationAudio}
          scenes={scenes}
          initialSceneId={canh}
        />
      ) : (
        <div className="relative overflow-hidden rounded-3xl bg-brand-100 shadow-xl ring-1 ring-white/70">
          <div className="relative aspect-[21/9]">
            {place.coverImage ? (
              <Image src={place.coverImage} alt={`Ảnh ${place.name}`} fill priority sizes="100vw" className="object-cover" />
            ) : (
              <div className="grid h-full place-items-center text-brand-400">
                <ImageIcon className="h-14 w-14" />
              </div>
            )}
          </div>
          <p className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-brand-900/75 px-3 py-1.5 text-sm font-semibold text-white backdrop-blur">
            <Orbit className="h-4 w-4 text-gold-400" /> Ảnh 360° của địa điểm này đang được nhóm cập nhật
          </p>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          <section aria-labelledby="gioi-thieu" className="glass p-5 sm:p-7">
            <h2 id="gioi-thieu" className="mb-4 flex items-center gap-2 text-xl font-extrabold text-brand-800">
              <BookOpen className="h-5 w-5 text-brand-600" /> Giới thiệu
            </h2>
            <Description text={place.description} />
          </section>

          {place.media.length > 0 && (
            <section aria-labelledby="anh-tu-lieu" className="glass p-5 sm:p-7">
              <h2 id="anh-tu-lieu" className="mb-4 flex items-center gap-2 text-xl font-extrabold text-brand-800">
                <ImageIcon className="h-5 w-5 text-brand-600" /> Ảnh tư liệu ({place.media.length})
              </h2>
              <Gallery
                placeName={place.name}
                items={place.media.map((m) => ({ id: m.id, url: m.url, thumbUrl: m.thumbUrl, title: m.title, caption: m.caption }))}
              />
            </section>
          )}
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <ChallengeBox placeId={place.id} placeName={place.name} questionCount={place._count.questions} />
          <section aria-labelledby="hoi-ai" className="glass p-4">
            <h2 id="hoi-ai" className="mb-3 flex items-center gap-2 text-lg font-extrabold text-brand-800">
              <Bot className="h-5 w-5 text-brand-600" /> Hỏi Trợ lý AI
            </h2>
            <ChatPanel
              compact
              placeId={place.id}
              greeting={`Em muốn biết thêm điều gì về ${place.name}? Hãy hỏi mình nhé!`}
              suggestions={[`${place.name} có gì đặc biệt?`, `${place.name} nằm ở đâu?`, `Ý nghĩa của ${place.name} là gì?`]}
            />
          </section>
        </aside>
      </div>

      {others.length > 0 && (
        <section aria-labelledby="dia-diem-khac" className="space-y-4">
          <h2 id="dia-diem-khac" className="section-bar text-xl sm:text-2xl">
            Khám phá thêm
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((p) => (
              <PlaceCard key={p.id} p={{ ...p, sceneCount: p._count.scenes }} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
