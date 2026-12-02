// Gửi sự kiện học tập về máy chủ (bỏ qua lỗi, không làm gián đoạn trải nghiệm)
export type TrackEvent = {
  type: "PLACE_VIEW" | "SCENE_VIEW" | "HOTSPOT_OPEN" | "NARRATION" | "TIME";
  placeId?: string;
  sceneId?: string;
  durationSec?: number;
  meta?: Record<string, string | number | boolean>;
};

export function track(e: TrackEvent | TrackEvent[], beacon = false) {
  if (typeof window === "undefined") return;
  const body = JSON.stringify(e);
  try {
    if (beacon && navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(
      () => {},
    );
  } catch {
    // bỏ qua
  }
}
