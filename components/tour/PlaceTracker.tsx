"use client";

import { useEffect } from "react";
import { track } from "@/lib/track-client";

/** Ghi nhận lượt xem địa điểm và thời gian ở lại trang (chỉ tính khi tab đang mở) */
export function PlaceTracker({ placeId }: { placeId: string }) {
  useEffect(() => {
    track({ type: "PLACE_VIEW", placeId });
    let since = document.visibilityState === "visible" ? Date.now() : 0;
    let total = 0;
    const pause = () => {
      if (since) total += (Date.now() - since) / 1000;
      since = 0;
    };
    const flush = () => {
      pause();
      const sec = Math.round(total);
      total = 0;
      if (sec >= 3) track({ type: "TIME", placeId, durationSec: sec }, true);
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") flush();
      else since = Date.now();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [placeId]);
  return null;
}
