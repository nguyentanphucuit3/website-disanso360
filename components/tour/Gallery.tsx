"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type GalleryItem = { id: string; url: string; thumbUrl: string | null; title: string; caption: string | null };

export function Gallery({ items, placeName }: { items: GalleryItem[]; placeName: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const shown = showAll ? items : items.slice(0, 12);

  const close = useCallback(() => setOpen(null), []);
  const move = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open !== null && !dlg.open) dlg.showModal();
    if (open === null && dlg.open) dlg.close();
  }, [open]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, move]);

  const cur = open !== null ? items[open] : null;

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((m, i) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="group block w-full overflow-hidden rounded-2xl bg-white/70 text-left ring-1 ring-white transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <span className="relative block aspect-[4/3] bg-brand-100">
                <Image
                  src={m.thumbUrl ?? m.url}
                  alt={m.title}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              </span>
              <span className="line-clamp-2 block px-2.5 py-2 text-xs font-semibold text-brand-900 sm:text-sm">{m.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {items.length > 12 && (
        <div className="mt-3 text-center">
          <button type="button" onClick={() => setShowAll((v) => !v)} className="btn btn-ghost btn-sm !text-brand-700 !ring-brand-200">
            {showAll ? "Thu gọn" : `Xem thêm ${items.length - 12} ảnh`}
          </button>
        </div>
      )}

      <dialog
        ref={dialogRef}
        onClose={close}
        onClick={(e) => e.target === dialogRef.current && close()}
        className="m-auto max-h-[94vh] w-[min(1100px,96vw)] overflow-hidden rounded-3xl bg-brand-950 p-0 text-white backdrop:bg-brand-950/80 backdrop:backdrop-blur-sm"
        aria-label={cur ? cur.title : `Ảnh tư liệu ${placeName}`}
      >
        {cur && (
          <figure className="flex max-h-[94vh] flex-col">
            <div className="relative h-[min(68vh,720px)] w-full bg-black">
              <Image src={cur.url} alt={cur.title} fill sizes="96vw" className="object-contain" />
              {items.length > 1 && (
                <>
                  <button type="button" onClick={() => move(-1)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-2 backdrop-blur hover:bg-white/35" aria-label="Ảnh trước">
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button type="button" onClick={() => move(1)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-2 backdrop-blur hover:bg-white/35" aria-label="Ảnh sau">
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
              <button type="button" onClick={close} className="absolute right-3 top-3 rounded-full bg-white/20 p-2 backdrop-blur hover:bg-white/35" aria-label="Đóng">
                <X className="h-5 w-5" />
              </button>
            </div>
            <figcaption className="overflow-y-auto px-5 py-4">
              <p className="text-xs text-white/60">
                {open! + 1} / {items.length}
              </p>
              <p className="text-lg font-extrabold text-gold-400">{cur.title}</p>
              {cur.caption && <p className="mt-1 text-sm leading-relaxed text-white/90">{cur.caption}</p>}
            </figcaption>
          </figure>
        )}
      </dialog>
    </>
  );
}
