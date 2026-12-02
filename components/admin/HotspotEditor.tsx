"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { Viewer } from "@photo-sphere-viewer/core";
import { MarkersPlugin, type MarkerConfig } from "@photo-sphere-viewer/markers-plugin";
import "@photo-sphere-viewer/core/index.css";
import "@photo-sphere-viewer/markers-plugin/index.css";
import { ArrowRightCircle, Camera, ImagePlus, Info, Loader2, MousePointerClick, Plus, Save, Trash2, X } from "lucide-react";
import { deleteHotspot, saveHotspot, updateScene } from "@/app/actions/admin";
import { LANG, deg, markerFor, panoDataFor, rad } from "@/components/tour/psv";
import type { TourHotspot } from "@/components/tour/types";
import { cn } from "@/lib/utils";
import { uploadImage } from "./upload";

type EditorScene = { id: string; title: string; panoramaUrl: string; haov: number | null; vaov: number | null; defaultYaw: number; defaultPitch: number };
type Draft = { type: "INFO" | "LINK"; yaw: number; pitch: number; title: string; content: string; imageUrl: string; videoUrl: string; targetSceneId: string };

const NEW = "__moi";
const round1 = (n: number) => Math.round(n * 10) / 10;
const toDraft = (h: TourHotspot): Draft => ({
  type: h.type === "LINK" ? "LINK" : "INFO",
  yaw: h.yaw,
  pitch: h.pitch,
  title: h.title,
  content: h.content ?? "",
  imageUrl: h.imageUrl ?? "",
  videoUrl: h.videoUrl ?? "",
  targetSceneId: h.targetSceneId ?? "",
});

export function HotspotEditor({ scene, hotspots, otherScenes, folder }: { scene: EditorScene; hotspots: TourHotspot[]; otherScenes: { id: string; title: string }[]; folder: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const markersRef = useRef<MarkersPlugin | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);

  // Các hàm gọi từ sự kiện của trình xem luôn đọc trạng thái mới nhất qua ref
  const stateRef = useRef({ hotspots, selected, draft });
  const syncRef = useRef<() => void>(() => {});
  const initial = useRef(scene);

  function pickHotspot(h: TourHotspot) {
    setSelected(h.id);
    setDraft(toDraft(h));
    setMsg({});
  }

  function placeAt(rawYaw: number, pitch: number) {
    const yaw = rawYaw > 180 ? rawYaw - 360 : rawYaw; // trình xem trả 0–360°, lưu dạng -180–180°
    const { selected: sel, draft: d } = stateRef.current;
    setMsg({});
    if (sel && d) {
      setDraft({ ...d, yaw: round1(yaw), pitch: round1(pitch) });
      return;
    }
    setSelected(NEW);
    setDraft({ type: "INFO", yaw: round1(yaw), pitch: round1(pitch), title: "", content: "", imageUrl: "", videoUrl: "", targetSceneId: otherScenes[0]?.id ?? "" });
  }

  const pickRef = useRef(pickHotspot);
  const placeRef = useRef(placeAt);

  useEffect(() => {
    stateRef.current = { hotspots, selected, draft };
    pickRef.current = pickHotspot;
    placeRef.current = placeAt;
    syncRef.current = () => {
      const plugin = markersRef.current;
      if (!plugin) return;
      const list: MarkerConfig[] = hotspots.map((h) => (h.id === selected && draft ? markerFor({ ...h, type: draft.type, yaw: draft.yaw, pitch: draft.pitch, title: draft.title || h.title }, "draft") : markerFor(h)));
      if (selected === NEW && draft) {
        list.push(markerFor({ id: NEW, type: draft.type, yaw: draft.yaw, pitch: draft.pitch, title: draft.title || "Điểm mới", content: null, imageUrl: null, audioUrl: null, videoUrl: null, targetSceneId: null }, "draft"));
      }
      plugin.setMarkers(list);
    };
    syncRef.current();
  });

  // Khởi tạo trình xem một lần (lùi một nhịp như trang tham quan)
  useEffect(() => {
    const box = boxRef.current;
    const s = initial.current;
    if (!box) return;
    let viewer: Viewer | null = null;
    const timer = window.setTimeout(() => {
      viewer = new Viewer({
        container: box,
        panorama: s.panoramaUrl,
        panoData: panoDataFor(s),
        defaultYaw: rad(s.defaultYaw),
        defaultPitch: rad(s.defaultPitch),
        defaultZoomLvl: 20,
        navbar: ["zoom", "move", "caption"],
        caption: `Đang sửa: ${s.title}`,
        lang: LANG,
        loadingTxt: "Đang tải ảnh 360°…",
        touchmoveTwoFingers: false,
        mousewheelCtrlKey: false,
        plugins: [[MarkersPlugin, { markers: [], defaultHoverScale: true }]],
      });
      const markers = viewer.getPlugin(MarkersPlugin) as MarkersPlugin;
      markers.addEventListener("select-marker", (e) => {
        if (e.marker.id === NEW) return;
        const h = stateRef.current.hotspots.find((x) => x.id === e.marker.id);
        if (h) pickRef.current(h);
      });
      // Nhấp vào chỗ trống trên ảnh: đặt điểm mới hoặc dời điểm đang sửa (nhấp trúng điểm thì sự kiện này không chạy)
      viewer.addEventListener("click", (e) => {
        if (!e.data.rightclick) placeRef.current(deg(e.data.yaw), deg(e.data.pitch));
      });
      viewerRef.current = viewer;
      markersRef.current = markers;
      syncRef.current();
    }, 0);
    return () => {
      window.clearTimeout(timer);
      viewer?.destroy();
      viewerRef.current = null;
      markersRef.current = null;
    };
  }, []);

  function close() {
    setSelected(null);
    setDraft(null);
  }

  function save() {
    if (!draft || !selected) return;
    start(async () => {
      const res = await saveHotspot(scene.id, selected === NEW ? null : selected, {
        type: draft.type,
        yaw: draft.yaw,
        pitch: draft.pitch,
        title: draft.title,
        content: draft.content || null,
        imageUrl: draft.imageUrl || null,
        videoUrl: draft.videoUrl || null,
        targetSceneId: draft.type === "LINK" ? draft.targetSceneId || null : null,
      });
      if ("error" in res) {
        setMsg({ error: res.error });
        return;
      }
      setMsg({ ok: `Đã lưu “${draft.title}”.` });
      close();
    });
  }

  function remove() {
    if (!selected || selected === NEW || !draft) return;
    if (!window.confirm(`Xoá điểm tương tác “${draft.title}”?`)) return;
    const id = selected;
    start(async () => {
      await deleteHotspot(id);
      setMsg({ ok: "Đã xoá điểm tương tác." });
      close();
    });
  }

  function setDefaultView() {
    const pos = viewerRef.current?.getPosition();
    if (!pos) return;
    start(async () => {
      await updateScene(scene.id, { title: scene.title, haov: scene.haov ?? 360, defaultYaw: round1(deg(pos.yaw) > 180 ? deg(pos.yaw) - 360 : deg(pos.yaw)), defaultPitch: round1(deg(pos.pitch)) });
      setMsg({ ok: "Đã đặt góc nhìn hiện tại làm góc mở đầu của cảnh." });
    });
  }

  function lookAt(h: TourHotspot) {
    markersRef.current?.gotoMarker(h.id, "8rpm").catch(() => {});
    pickHotspot(h);
  }

  async function onImage(file: File | undefined) {
    if (!file || !draft) return;
    setUploading(true);
    try {
      const up = await uploadImage(file, "photo", folder);
      setDraft((d) => (d ? { ...d, imageUrl: up.url } : d));
    } catch (e) {
      setMsg({ error: e instanceof Error ? e.message : "Tải ảnh thất bại." });
    } finally {
      setUploading(false);
    }
  }

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
      <div className="space-y-3">
        <div className="relative overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/60">
          <div ref={boxRef} className="h-[62vh] min-h-[360px] w-full bg-brand-900" role="application" aria-label={`Ảnh 360° cảnh ${scene.title}. Nhấp vào ảnh để đặt điểm tương tác.`} />
          <p className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-brand-900/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
            <MousePointerClick className="mr-1 inline h-3.5 w-3.5" />
            {selected ? "Nhấp vào ảnh để dời điểm đang sửa (màu đỏ)" : "Nhấp vào chỗ cần đặt điểm mới · nhấp vào điểm có sẵn để sửa"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-ghost btn-sm" onClick={setDefaultView} disabled={pending}>
            <Camera className="h-4 w-4" /> Lấy góc nhìn hiện tại làm góc mở đầu
          </button>
          {msg.ok && (
            <p role="status" className="text-sm font-semibold text-green-700">
              {msg.ok}
            </p>
          )}
        </div>
        <section aria-labelledby="ds-diem" className="glass p-4">
          <h2 id="ds-diem" className="mb-2 font-extrabold text-brand-800">
            Điểm tương tác trong cảnh ({hotspots.length})
          </h2>
          {hotspots.length ? (
            <ul className="flex flex-wrap gap-2">
              {hotspots.map((h) => (
                <li key={h.id}>
                  <button type="button" onClick={() => lookAt(h)} className={cn("chip hover:bg-white", selected === h.id && "ring-2 ring-red-500")}>
                    {h.type === "LINK" ? <ArrowRightCircle className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />}
                    {h.title}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-brand-900/70">Chưa có điểm nào. Nhấp lên ảnh 360° để thêm điểm đầu tiên.</p>
          )}
        </section>
      </div>

      <aside className="glass h-fit space-y-3 p-5 xl:sticky xl:top-24" aria-label="Thông tin điểm tương tác">
        {!draft ? (
          <div className="space-y-3 text-sm text-brand-900/80">
            <h2 className="text-lg font-extrabold text-brand-800">Cách gắn điểm tương tác</h2>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Xoay ảnh tới hiện vật cần giới thiệu.</li>
              <li>Nhấp chuột đúng vào hiện vật: một điểm đỏ xuất hiện.</li>
              <li>Chọn loại: <strong>Thông tin</strong> (hiện bài giới thiệu, ảnh) hoặc <strong>Chuyển cảnh</strong> (mũi tên sang cảnh khác).</li>
              <li>Nhập tên, nội dung rồi bấm Lưu.</li>
            </ol>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => placeAt(deg(viewerRef.current?.getPosition().yaw ?? 0), deg(viewerRef.current?.getPosition().pitch ?? 0))}>
              <Plus className="h-4 w-4" /> Thêm điểm ở giữa khung nhìn
            </button>
            {msg.error && <p className="font-semibold text-red-600">{msg.error}</p>}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-lg font-extrabold text-brand-800">{selected === NEW ? "Điểm tương tác mới" : "Sửa điểm tương tác"}</h2>
              <button type="button" onClick={close} className="rounded-full p-1 text-brand-700 hover:bg-white/70" aria-label="Đóng, không lưu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <fieldset className="flex gap-2">
              <legend className="sr-only">Loại điểm</legend>
              {(
                [
                  ["INFO", "Thông tin", Info],
                  ["LINK", "Chuyển cảnh", ArrowRightCircle],
                ] as const
              ).map(([v, label, Icon]) => (
                <label key={v} className={cn("chip flex-1 cursor-pointer justify-center py-2", draft.type === v ? "bg-brand-600 text-white" : "hover:bg-white")}>
                  <input type="radio" name="hs-type" value={v} checked={draft.type === v} onChange={() => set("type", v)} className="sr-only" />
                  <Icon className="h-4 w-4" /> {label}
                </label>
              ))}
            </fieldset>
            <label className="block">
              <span className="label">Tên điểm (hiện khi rê chuột)</span>
              <input value={draft.title} onChange={(e) => set("title", e.target.value)} maxLength={160} className="input" placeholder={draft.type === "LINK" ? "vd: Vào gian trưng bày" : "vd: Mộ chum Sa Huỳnh"} />
            </label>
            {draft.type === "LINK" ? (
              <label className="block">
                <span className="label">Chuyển tới cảnh</span>
                {otherScenes.length ? (
                  <select value={draft.targetSceneId} onChange={(e) => set("targetSceneId", e.target.value)} className="input">
                    <option value="">— Chọn cảnh —</option>
                    {otherScenes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="block text-sm text-orange-700">Địa điểm mới có một cảnh. Hãy thêm cảnh khác trước.</span>
                )}
              </label>
            ) : (
              <>
                <label className="block">
                  <span className="label">Nội dung giới thiệu</span>
                  <textarea value={draft.content} onChange={(e) => set("content", e.target.value)} maxLength={5000} rows={7} className="input text-sm" />
                </label>
                <div>
                  <span className="label">Ảnh minh hoạ</span>
                  {draft.imageUrl && (
                    <div className="relative mb-2 aspect-[4/3] overflow-hidden rounded-xl bg-brand-100">
                      <Image src={draft.imageUrl} alt={draft.title || "Ảnh minh hoạ"} fill sizes="340px" className="object-cover" />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <label className="btn btn-ghost btn-sm cursor-pointer">
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} {draft.imageUrl ? "Đổi ảnh" : "Tải ảnh"}
                      <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => void onImage(e.target.files?.[0])} />
                    </label>
                    {draft.imageUrl && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => set("imageUrl", "")}>
                        <X className="h-4 w-4" /> Bỏ ảnh
                      </button>
                    )}
                  </div>
                </div>
                <label className="block">
                  <span className="label">Video (đường dẫn .mp4, không bắt buộc)</span>
                  <input value={draft.videoUrl} onChange={(e) => set("videoUrl", e.target.value)} type="url" maxLength={500} className="input text-sm" />
                </label>
              </>
            )}
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm">
                <span className="label">Góc ngang (yaw)</span>
                <input type="number" step={0.1} min={-180} max={180} value={draft.yaw} onChange={(e) => set("yaw", Number(e.target.value))} className="input" />
              </label>
              <label className="block text-sm">
                <span className="label">Góc dọc (pitch)</span>
                <input type="number" step={0.1} min={-90} max={90} value={draft.pitch} onChange={(e) => set("pitch", Number(e.target.value))} className="input" />
              </label>
            </div>
            {msg.error && (
              <p role="alert" className="text-sm font-semibold text-red-600">
                {msg.error}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={save} disabled={pending || uploading}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Lưu điểm
              </button>
              {selected !== NEW && (
                <button type="button" className="btn btn-danger" onClick={remove} disabled={pending}>
                  <Trash2 className="h-4 w-4" /> Xoá
                </button>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
