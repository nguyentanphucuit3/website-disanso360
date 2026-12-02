"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { ImagePlus, Loader2, Save, Trash2 } from "lucide-react";
import { addMedia, deleteMedia, updateMedia } from "@/app/actions/admin";
import { uploadImage } from "./upload";

type MediaRow = { id: string; url: string; thumbUrl: string | null; title: string; caption: string | null };

function MediaItem({ m }: { m: MediaRow }) {
  const [title, setTitle] = useState(m.title);
  const [caption, setCaption] = useState(m.caption ?? "");
  const [pending, start] = useTransition();
  const dirty = title !== m.title || caption !== (m.caption ?? "");
  return (
    <li className="overflow-hidden rounded-2xl bg-white/75 ring-1 ring-brand-100">
      <div className="relative aspect-[3/2] bg-brand-100">
        <Image src={m.thumbUrl ?? m.url} alt={m.title} fill sizes="260px" className="object-cover" />
      </div>
      <div className="space-y-2 p-3">
        <label className="block text-sm">
          <span className="sr-only">Tên ảnh</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className="input py-1.5 text-sm font-semibold" />
        </label>
        <label className="block text-sm">
          <span className="sr-only">Chú thích</span>
          <textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={1000} rows={2} placeholder="Chú thích, nguồn ảnh…" className="input py-1.5 text-xs" />
        </label>
        <div className="flex justify-between gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!dirty || pending || !title.trim()}
            onClick={() => start(() => updateMedia(m.id, { title, caption }))}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Lưu
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={pending}
            aria-label={`Xoá ảnh ${m.title}`}
            onClick={() => {
              if (window.confirm(`Xoá ảnh "${m.title}"?`)) start(() => deleteMedia(m.id));
            }}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </li>
  );
}

export function GalleryManager({ placeId, placeSlug, media }: { placeId: string; placeSlug: string; media: MediaRow[] }) {
  const [progress, setProgress] = useState<string>("");
  const [error, setError] = useState("");

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const list = Array.from(files).slice(0, 20);
    for (const [i, f] of list.entries()) {
      setProgress(`Đang tải ảnh ${i + 1}/${list.length}…`);
      try {
        const up = await uploadImage(f, "photo", `tu-lieu/${placeSlug}`);
        await addMedia(placeId, { url: up.url, thumbUrl: up.thumbUrl, title: f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 200) || "Ảnh tư liệu" });
      } catch (e) {
        setError(`${f.name}: ${e instanceof Error ? e.message : "không tải được"}`);
      }
    }
    setProgress("");
  }

  return (
    <section aria-labelledby="anh-tu-lieu" className="glass space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="anh-tu-lieu" className="text-lg font-extrabold text-brand-800">
            Ảnh tư liệu ({media.length})
          </h2>
          <p className="text-sm text-brand-900/70">Ảnh hiện vật, tư liệu, ảnh nhóm khảo sát… hiện ở mục “Thư viện ảnh” của địa điểm.</p>
        </div>
        <label className="btn btn-gold btn-sm cursor-pointer">
          {progress ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} {progress || "Thêm ảnh (chọn nhiều)"}
          <input type="file" accept="image/*" multiple className="sr-only" disabled={!!progress} onChange={(e) => void addFiles(e.target.files).then(() => (e.target.value = ""))} />
        </label>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
      {media.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {media.map((m) => (
            <MediaItem key={m.id} m={m} />
          ))}
        </ul>
      ) : (
        <p className="rounded-xl bg-white/60 p-3 text-sm text-brand-900/70">Chưa có ảnh tư liệu.</p>
      )}
    </section>
  );
}
