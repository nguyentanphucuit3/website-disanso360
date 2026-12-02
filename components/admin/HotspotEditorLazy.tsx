"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

// Trình xem 360° dùng WebGL nên chỉ chạy trên trình duyệt
export const HotspotEditorLazy = dynamic(() => import("./HotspotEditor").then((m) => m.HotspotEditor), {
  ssr: false,
  loading: () => (
    <div className="grid h-[62vh] min-h-[360px] place-items-center rounded-3xl bg-gradient-to-br from-brand-800 to-brand-500 text-white shadow-2xl">
      <span className="inline-flex items-center gap-2 font-semibold">
        <Loader2 className="h-5 w-5 animate-spin" /> Đang mở ảnh 360°…
      </span>
    </div>
  ),
});
