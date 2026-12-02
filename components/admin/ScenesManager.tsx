"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Crosshair, Loader2, Save, Trash2, Upload } from "lucide-react";
import { addScene, deleteScene, moveScene, updateScene } from "@/app/actions/admin";
import { uploadImage } from "./upload";

type SceneRow = { id: string; title: string; thumbUrl: string | null; panoramaUrl: string; haov: number | null; defaultYaw: number; defaultPitch: number; hotspots: number };

function SceneItem({ s, index, total, placeId }: { s: SceneRow; index: number; total: number; placeId: string }) {
  const [title, setTitle] = useState(s.title);
  const [haov, setHaov] = useState(String(s.haov ?? 360));
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const dirty = title !== s.title || Number(haov) !== (s.haov ?? 360);

  function save() {
    const h = Number(haov);
    if (title.trim().length < 2 || !(h >= 30 && h <= 360)) {
      setMsg("Tên cảnh ít nhất 2 kí tự, góc ngang từ 30 đến 360 độ.");
      return;
    }
    start(async () => {
      await updateScene(s.id, { title, haov: h, defaultYaw: s.defaultYaw, defaultPitch: s.defaultPitch });
      setMsg("Đã lưu.");
    });
  }

  return (
    <li className="grid gap-3 rounded-2xl bg-white/70 p-3 ring-1 ring-brand-100 sm:grid-cols-[160px_1fr_auto] sm:items-center">
      <div className="relative aspect-[2/1] overflow-hidden rounded-xl bg-brand-200">
        {s.thumbUrl && <Image src={s.thumbUrl} alt="" fill sizes="160px" className="object-cover" />}
        <span className="absolute left-1.5 top-1.5 rounded-full bg-brand-900/75 px-2 text-xs font-bold text-white">{index + 1}</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_130px]">
        <label className="text-sm">
          <span className="label">Tên cảnh</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="input" />
        </label>
        <label className="text-sm">
          <span className="label">Góc ngang (độ)</span>
          <input value={haov} onChange={(e) => setHaov(e.target.value)} type="number" min={30} max={360} className="input" />
        </label>
        <p className="text-xs text-brand-900/65 sm:col-span-2">
          {s.hotspots} điểm tương tác{dirty && " · có thay đổi chưa lưu"}
          {msg && <span className="ml-2 font-semibold text-brand-700">{msg}</span>}
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5 sm:flex-col">
        <Link href={`/quan-tri/dia-diem/${placeId}/canh/${s.id}`} className="btn btn-gold btn-sm">
          <Crosshair className="h-4 w-4" /> Điểm tương tác
        </Link>
        <div className="flex gap-1.5">
          <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={pending || !dirty} aria-label={`Lưu cảnh ${s.title}`}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={pending || index === 0} onClick={() => start(() => moveScene(s.id, -1))} aria-label="Đưa lên">
            <ArrowUp className="h-4 w-4" />
          </button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={pending || index === total - 1} onClick={() => start(() => moveScene(s.id, 1))} aria-label="Đưa xuống">
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={pending}
            aria-label={`Xoá cảnh ${s.title}`}
            onClick={() => {
              if (window.confirm(`Xoá cảnh "${s.title}" cùng ${s.hotspots} điểm tương tác? Không hoàn tác được.`)) start(() => deleteScene(s.id));
            }}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </li>
  );
}

export function ScenesManager({ placeId, placeSlug, scenes }: { placeId: string; placeSlug: string; scenes: SceneRow[] }) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [haov, setHaov] = useState("360");
  const [ratio, setRatio] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(f: File | undefined) {
    setError("");
    setFile(f ?? null);
    setRatio(null);
    if (!f) return;
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 120));
    try {
      const bmp = await createImageBitmap(f);
      const r = bmp.width / bmp.height;
      setRatio(r);
      // ảnh toàn cảnh chuẩn có tỉ lệ 2:1; ảnh panorama điện thoại thường rộng hơn nhưng không đủ 360°
      setHaov(r > 1.9 && r < 2.1 ? "360" : String(Math.min(360, Math.max(30, Math.round(r * 60)))));
      bmp.close();
    } catch {
      /* không đọc được kích thước: giữ mặc định */
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    if (title.trim().length < 2) {
      setError("Nhập tên cảnh (ít nhất 2 kí tự).");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const up = await uploadImage(file, "panorama", `canh-360/${placeSlug}`);
      await addScene(placeId, { title, panoramaUrl: up.url, thumbUrl: up.thumbUrl, haov: Number(haov) || 360 });
      setFile(null);
      setTitle("");
      setRatio(null);
      (e.target as HTMLFormElement).reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thêm được cảnh.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="canh-360" className="glass space-y-4 p-5 sm:p-6">
      <div>
        <h2 id="canh-360" className="text-lg font-extrabold text-brand-800">
          Cảnh 360° ({scenes.length})
        </h2>
        <p className="text-sm text-brand-900/70">Cảnh đầu tiên là cảnh mở ra khi học sinh vào tham quan. Thêm điểm tương tác cho từng cảnh bằng nút vàng.</p>
      </div>
      {scenes.length > 0 ? (
        <ol className="space-y-3">
          {scenes.map((s, i) => (
            <SceneItem key={s.id} s={s} index={i} total={scenes.length} placeId={placeId} />
          ))}
        </ol>
      ) : (
        <p className="rounded-xl bg-white/60 p-3 text-sm text-brand-900/70">Chưa có cảnh 360° – địa điểm sẽ chỉ hiện ảnh bìa và bài giới thiệu.</p>
      )}

      <form onSubmit={add} className="space-y-3 rounded-2xl border-2 border-dashed border-brand-200 bg-white/50 p-4">
        <h3 className="font-extrabold text-brand-800">Thêm cảnh mới</h3>
        <p className="text-xs text-brand-900/65">
          Ảnh toàn cảnh 360° dạng equirectangular (tỉ lệ 2:1, chụp bằng điện thoại chế độ Photo Sphere/Panorama 360 hoặc máy ảnh 360). Ảnh lớn sẽ được thu nhỏ còn rộng 6144 px.
        </p>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_140px]">
          <label className="text-sm">
            <span className="label">Ảnh 360°</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(e) => void pick(e.target.files?.[0])}
              className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-brand-600 file:px-4 file:py-2 file:font-semibold file:text-white"
            />
          </label>
          <label className="text-sm">
            <span className="label">Tên cảnh</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="vd: Sân trước di tích" className="input" />
          </label>
          <label className="text-sm">
            <span className="label">Góc ngang (độ)</span>
            <input value={haov} onChange={(e) => setHaov(e.target.value)} type="number" min={30} max={360} className="input" />
          </label>
        </div>
        {ratio !== null && (ratio < 1.9 || ratio > 2.1) && (
          <p className="rounded-xl bg-gold-300/30 p-2 text-xs font-semibold text-[#6b4e00]">
            Ảnh có tỉ lệ {ratio.toFixed(2)}:1, chưa phải ảnh 360° đầy đủ. Hãy nhập đúng góc ngang thực của ảnh (ví dụ ảnh panorama 180° thì nhập 180) để ảnh không bị méo.
          </p>
        )}
        <button className="btn btn-primary" disabled={!file || busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} {busy ? "Đang tải ảnh lên…" : "Thêm cảnh"}
        </button>
        {error && (
          <p role="alert" className="text-sm font-semibold text-red-600">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
