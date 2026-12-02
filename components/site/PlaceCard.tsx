import Image from "next/image";
import Link from "next/link";
import { Orbit, ImageIcon } from "lucide-react";
import { PLACE_KINDS, SUBJECTS } from "@/lib/constants";

export type PlaceCardData = {
  slug: string;
  name: string;
  summary: string;
  kind: string;
  subjects: string[];
  coverImage: string | null;
  sceneCount: number;
};

export function PlaceCard({ p, priority = false }: { p: PlaceCardData; priority?: boolean }) {
  const has360 = p.sceneCount > 0;
  return (
    <Link href={`/kham-pha/${p.slug}`} className="glass tile-3d group flex flex-col overflow-hidden p-3">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-brand-100">
        {p.coverImage ? (
          <Image
            src={p.coverImage}
            alt={`Ảnh ${p.name}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-105"
            priority={priority}
          />
        ) : (
          <div className="grid h-full place-items-center text-brand-400">
            <ImageIcon className="h-10 w-10" />
          </div>
        )}
        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold shadow ${
            has360 ? "bg-gold-400 text-[#3b2a00]" : "bg-white/90 text-brand-700"
          }`}
        >
          <Orbit className="h-3.5 w-3.5" /> {has360 ? `${p.sceneCount} cảnh 360°` : "Đang cập nhật 360°"}
        </span>
      </div>
      <div className="mt-3 rounded-2xl bg-gradient-to-r from-brand-700 to-brand-400 px-4 py-2.5 text-center text-base font-extrabold uppercase tracking-wide text-gold-400 shadow-lg">
        {p.name}
      </div>
      <p className="mt-2 line-clamp-2 px-1 text-center text-sm text-brand-900/80">{p.summary}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        <span className="chip">{PLACE_KINDS[p.kind] ?? p.kind}</span>
        {p.subjects.map((s) => (
          <span key={s} className="chip">
            {SUBJECTS[s] ?? s}
          </span>
        ))}
      </div>
      <span className="mt-auto pt-3 text-center text-sm font-bold text-brand-600 group-hover:text-brand-500">
        {has360 ? "Khám phá 360° →" : "Xem hồ sơ di sản →"}
      </span>
    </Link>
  );
}
