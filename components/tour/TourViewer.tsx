"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Viewer } from "@photo-sphere-viewer/core";
import { MarkersPlugin } from "@photo-sphere-viewer/markers-plugin";
import "@photo-sphere-viewer/core/index.css";
import "@photo-sphere-viewer/markers-plugin/index.css";
import { Expand, Shrink, Volume2, Square, X, MapPin, Info, MousePointerClick, ArrowRightCircle, HelpCircle } from "lucide-react";
import { useSpeech } from "@/components/hooks/useSpeech";
import { track } from "@/lib/track-client";
import { cn } from "@/lib/utils";
import { hotspotSpeech, NO_VIETNAMESE_VOICE, placeSpeech } from "@/lib/giong-doc";
import type { TourHotspot, TourScene } from "./types";
import { LANG, markersFor, panoDataFor, rad } from "./psv";

export function TourViewer({
  placeId,
  placeName,
  narration,
  narrationAudio,
  scenes,
  initialSceneId,
}: {
  placeId: string;
  placeName: string;
  narration: string | null;
  narrationAudio: string | null;
  scenes: TourScene[];
  initialSceneId?: string | null;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const markersRef = useRef<MarkersPlugin | null>(null);
  const [sceneId, setSceneId] = useState(
    () => scenes.find((s) => s.id === initialSceneId)?.id ?? scenes[0]?.id,
  );
  const [active, setActive] = useState<TourHotspot | null>(null);
  const [full, setFull] = useState(false);
  const [narrating, setNarrating] = useState(false);
  const [voiceNote, setVoiceNote] = useState(false);
  const { speak, stop, playAudio, speaking, canSpeak } = useSpeech();
  const scene = scenes.find((s) => s.id === sceneId) ?? scenes[0];
  const goSceneRef = useRef<(id: string) => void>(() => {});
  const openRef = useRef<(h: TourHotspot) => void>(() => {});
  const initialScene = useRef(scene);

  const openHotspot = useCallback(
    (h: TourHotspot) => {
      if (h.type === "LINK" && h.targetSceneId) {
        goSceneRef.current(h.targetSceneId);
        return;
      }
      setActive(h);
      track({ type: "HOTSPOT_OPEN", placeId, meta: { hotspot: h.id, title: h.title.slice(0, 120) } });
    },
    [placeId],
  );

  // Khởi tạo trình xem một lần. Lùi một nhịp để khi React gắn–gỡ–gắn lại (chế độ dev)
  // không tạo rồi huỷ ngay một trình xem đang tải ảnh (làm kẹt bộ nhớ đệm ảnh).
  useEffect(() => {
    const box = boxRef.current;
    const first = initialScene.current;
    if (!box || !first) return;
    let viewer: Viewer | null = null;
    const timer = window.setTimeout(() => {
      viewer = new Viewer({
        container: box,
        panorama: first.panoramaUrl,
        panoData: panoDataFor(first),
        caption: `${placeName} – ${first.title}`,
        defaultYaw: rad(first.defaultYaw),
        defaultPitch: rad(first.defaultPitch),
        defaultZoomLvl: 30,
        navbar: ["zoom", "move", "caption"],
        lang: LANG,
        loadingTxt: "Đang tải ảnh 360°…",
        touchmoveTwoFingers: false,
        mousewheelCtrlKey: false,
        plugins: [[MarkersPlugin, { markers: markersFor(first), defaultHoverScale: true }]],
      });
      const markers = viewer.getPlugin(MarkersPlugin) as MarkersPlugin;
      markers.addEventListener("select-marker", (e) => {
        const h = e.marker.data as TourHotspot | undefined;
        if (h) openRef.current(h);
      });
      viewerRef.current = viewer;
      markersRef.current = markers;
    }, 0);
    return () => {
      window.clearTimeout(timer);
      viewer?.destroy();
      viewerRef.current = null;
      markersRef.current = null;
    };
  }, [placeName]);

  const goScene = useCallback(
    (id: string) => {
      const next = scenes.find((s) => s.id === id);
      const viewer = viewerRef.current;
      if (!next || !viewer || next.id === sceneId) return;
      setActive(null);
      setSceneId(next.id);
      markersRef.current?.clearMarkers();
      void viewer
        .setPanorama(next.panoramaUrl, {
          caption: `${placeName} – ${next.title}`,
          position: { yaw: rad(next.defaultYaw), pitch: rad(next.defaultPitch) },
          panoData: panoDataFor(next),
          transition: { speed: 1200, rotation: true },
        })
        .then(() => markersRef.current?.setMarkers(markersFor(next)))
        .catch(() => {});
    },
    [placeName, sceneId, scenes],
  );

  useEffect(() => {
    goSceneRef.current = goScene;
    openRef.current = openHotspot;
  }, [goScene, openHotspot]);

  // Ghi nhận cảnh đang xem + giữ liên kết ?canh= để chia sẻ đúng cảnh
  useEffect(() => {
    if (!scene) return;
    track({ type: "SCENE_VIEW", placeId, sceneId: scene.id });
    const url = new URL(window.location.href);
    url.searchParams.set("canh", scene.id);
    window.history.replaceState(window.history.state, "", url);
  }, [placeId, scene]);

  // Toàn màn hình cho cả khung (gồm bảng thông tin và danh sách cảnh)
  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === wrapRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  useEffect(() => {
    viewerRef.current?.autoSize();
  }, [full]);

  // Lời nhắc "chưa có giọng tiếng Việt" tự ẩn sau vài giây
  useEffect(() => {
    if (!voiceNote) return;
    const t = window.setTimeout(() => setVoiceNote(false), 8000);
    return () => window.clearTimeout(t);
  }, [voiceNote]);

  function toggleFull() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void wrapRef.current?.requestFullscreen?.();
  }

  function toggleNarration() {
    if (speaking) {
      stop();
      setNarrating(false);
      return;
    }
    const done = () => setNarrating(false);
    if (narrationAudio) playAudio(narrationAudio, done);
    else if (!speak(placeSpeech(placeName, narration), done)) {
      setVoiceNote(true);
      return;
    }
    setNarrating(true);
    track({ type: "NARRATION", placeId, meta: { kind: "place" } });
  }

  function readHotspot(h: TourHotspot) {
    // Đang đọc hiện vật thì bấm lần nữa để dừng; đang thuyết minh chung thì chuyển sang đọc hiện vật
    setNarrating(false);
    if (speaking && !narrating) {
      stop();
      return;
    }
    if (h.audioUrl) playAudio(h.audioUrl);
    else if (!speak(hotspotSpeech(h.title, h.content))) return;
    track({ type: "NARRATION", placeId, meta: { kind: "hotspot", hotspot: h.id } });
  }

  function focusHotspot(h: TourHotspot) {
    markersRef.current?.gotoMarker(h.id, "10rpm").catch(() => {});
    openHotspot(h);
  }

  if (!scene) return null;

  return (
    <div ref={wrapRef} className={cn("flex flex-col gap-3", full && "h-screen bg-brand-950 p-3")}>
      <div className="relative overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/60">
        <div
          ref={boxRef}
          className={cn("w-full bg-brand-900", full ? "h-[calc(100vh-170px)]" : "h-[58vh] min-h-[340px] max-h-[680px]")}
          aria-label={`Ảnh 360° ${placeName} – ${scene.title}. Kéo để xoay, cuộn để thu phóng.`}
          role="application"
        />

        {/* Thanh công cụ */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3">
          <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-brand-900/70 px-3 py-1.5 text-sm font-semibold text-white backdrop-blur">
            <MapPin className="h-4 w-4 text-gold-400" /> {scene.title}
          </span>
          <div className="pointer-events-auto flex gap-2">
            <button type="button" onClick={toggleNarration} className="btn btn-gold btn-sm">
              {speaking && narrating ? <Square className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              {speaking && narrating ? "Dừng" : "Nghe thuyết minh"}
            </button>
            <button type="button" onClick={toggleFull} className="btn btn-ghost btn-sm" aria-label={full ? "Thoát toàn màn hình" : "Xem toàn màn hình"}>
              {full ? <Shrink className="h-4 w-4" /> : <Expand className="h-4 w-4" />}
            </button>
          </div>
          {voiceNote && (
            <p role="status" className="pointer-events-auto w-full rounded-xl bg-brand-900/80 px-3 py-2 text-xs text-white backdrop-blur sm:ml-auto sm:w-auto sm:max-w-xs">
              {NO_VIETNAMESE_VOICE}
            </p>
          )}
        </div>

        {!scene.hotspots.length && (
          <p className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 rounded-full bg-brand-900/70 px-3 py-1 text-xs text-white backdrop-blur">
            <MousePointerClick className="mr-1 inline h-3.5 w-3.5" /> Kéo để xoay 360°, cuộn hoặc chụm hai ngón để thu phóng
          </p>
        )}

        {/* Bảng thông tin điểm tương tác */}
        {active && (
          <aside
            className="glass absolute bottom-14 right-3 top-16 z-10 flex w-[min(380px,calc(100%-24px))] flex-col overflow-hidden"
            aria-label={`Thông tin: ${active.title}`}
          >
            <div className="flex items-start justify-between gap-2 border-b border-white/60 px-4 py-3">
              <h3 className="text-base font-extrabold text-brand-800">{active.title}</h3>
              <button type="button" onClick={() => (stop(), setActive(null))} className="rounded-full p-1 text-brand-700 hover:bg-white/70" aria-label="Đóng">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm leading-relaxed text-brand-950">
              {active.imageUrl && (
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-brand-100">
                  <Image src={active.imageUrl} alt={active.title} fill sizes="380px" className="object-cover" />
                </div>
              )}
              {active.content ? (
                active.content.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)
              ) : (
                <p className="text-brand-900/60">Nội dung đang được cập nhật.</p>
              )}
              {active.videoUrl && (
                <video src={active.videoUrl} controls className="w-full rounded-xl" preload="none">
                  Trình duyệt không hỗ trợ video.
                </video>
              )}
            </div>
            {active.audioUrl || canSpeak(hotspotSpeech(active.title, active.content)) ? (
              <div className="border-t border-white/60 px-4 py-3">
                <button type="button" onClick={() => readHotspot(active)} className="btn btn-primary btn-sm w-full">
                  {speaking && !narrating ? <Square className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  {speaking && !narrating ? "Dừng đọc" : "Nghe giới thiệu hiện vật"}
                </button>
              </div>
            ) : (
              <p className="border-t border-white/60 px-4 py-3 text-xs text-brand-900/70">{NO_VIETNAMESE_VOICE}</p>
            )}
          </aside>
        )}
      </div>

      {/* Danh sách cảnh */}
      {scenes.length > 1 && (
        <nav aria-label="Chọn cảnh 360°" className="flex gap-3 overflow-x-auto pb-1">
          {scenes.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goScene(s.id)}
              aria-current={s.id === scene.id ? "true" : undefined}
              className={cn(
                "group relative w-36 shrink-0 overflow-hidden rounded-2xl text-left ring-2 transition sm:w-44",
                s.id === scene.id ? "ring-gold-400 shadow-lg" : "ring-white/70 hover:ring-brand-300",
              )}
            >
              <span className="relative block aspect-[2/1] bg-brand-200">
                {s.thumbUrl && <Image src={s.thumbUrl} alt="" fill sizes="176px" className="object-cover" />}
              </span>
              <span
                className={cn(
                  "block truncate px-2 py-1.5 text-xs font-bold",
                  s.id === scene.id ? "bg-heritage text-gold-400" : "bg-white/85 text-brand-800",
                )}
              >
                {i + 1}. {s.title}
              </span>
            </button>
          ))}
        </nav>
      )}

      {/* Danh sách điểm tương tác (thay thế cho thao tác trên ảnh) */}
      {scene.hotspots.length > 0 && (
        <div className={cn("flex flex-wrap gap-2", full && "hidden")}>
          <span className="py-1 text-sm font-semibold text-brand-800">Điểm tương tác:</span>
          {scene.hotspots.map((h) => (
            <button key={h.id} type="button" onClick={() => focusHotspot(h)} className="chip hover:bg-white">
              {h.type === "LINK" ? (
                <ArrowRightCircle className="h-3.5 w-3.5" />
              ) : h.type === "QUESTION" ? (
                <HelpCircle className="h-3.5 w-3.5" />
              ) : (
                <Info className="h-3.5 w-3.5" />
              )}
              {h.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
