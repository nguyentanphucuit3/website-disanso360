"use client";

import dynamic from "next/dynamic";

// Leaflet cần window nên chỉ tải trên trình duyệt
export const PlacesMapLazy = dynamic(() => import("./PlacesMap").then((m) => m.PlacesMap), {
  ssr: false,
  loading: () => <div className="h-[420px] w-full animate-pulse rounded-3xl bg-brand-100/70" />,
});
