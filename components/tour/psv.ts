// Phần dùng chung cho trình xem 360° (Photo Sphere Viewer): trang tham quan và trình sửa điểm tương tác

import type { PanoData } from "@photo-sphere-viewer/core";
import type { MarkerConfig } from "@photo-sphere-viewer/markers-plugin";
import type { TourScene } from "./types";

export const ICON = {
  INFO: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="12" r="10" stroke-width="0"/><path d="M12 16v-5M12 8h.01"/></svg>`,
  LINK: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  QUESTION: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/></svg>`,
};

export const LANG = {
  zoom: "Thu phóng",
  zoomOut: "Thu nhỏ",
  zoomIn: "Phóng to",
  moveUp: "Nhìn lên",
  moveDown: "Nhìn xuống",
  moveLeft: "Xoay trái",
  moveRight: "Xoay phải",
  description: "Mô tả",
  download: "Tải về",
  fullscreen: "Toàn màn hình",
  loadError: "Không tải được ảnh 360°",
  twoFingers: "Dùng hai ngón tay để di chuyển",
  ctrlZoom: "Giữ Ctrl và cuộn chuột để thu phóng",
  menu: "Menu",
  close: "Đóng",
};

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const rad = (deg: number) => (deg * Math.PI) / 180;
export const deg = (r: number) => (r * 180) / Math.PI;

/** Ảnh chưa đủ 360°×180°: đặt phần ảnh có thật vào giữa khung toàn cảnh */
export function panoDataFor(s: Pick<TourScene, "haov" | "vaov">) {
  if (!s.haov && !s.vaov) return undefined;
  return (img: HTMLImageElement): PanoData => {
    const haov = s.haov ?? 360;
    const fullWidth = Math.round((img.width * 360) / haov);
    const fullHeight = Math.round(fullWidth / 2);
    return {
      isEquirectangular: true,
      fullWidth,
      fullHeight,
      croppedWidth: img.width,
      croppedHeight: img.height,
      croppedX: Math.round((fullWidth - img.width) / 2),
      croppedY: Math.max(0, Math.round((fullHeight - img.height) / 2)),
    };
  };
}

export function markerFor(h: TourScene["hotspots"][number], extraClass = ""): MarkerConfig {
  return {
    id: h.id,
    position: { yaw: rad(h.yaw), pitch: rad(h.pitch) },
    html: `<div class="ds-hotspot ${h.type === "LINK" ? "link" : h.type === "QUESTION" ? "question" : ""} ${extraClass}">${ICON[h.type]}</div>`,
    size: { width: 44, height: 44 },
    anchor: "center center",
    tooltip: { content: esc(h.title), position: "top center" },
    data: h,
  };
}

export const markersFor = (s: TourScene): MarkerConfig[] => s.hotspots.map((h) => markerFor(h));
