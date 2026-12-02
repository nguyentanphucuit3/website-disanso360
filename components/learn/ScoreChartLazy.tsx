"use client";

import dynamic from "next/dynamic";

// Recharts đo kích thước khung nên chỉ dựng ở trình duyệt
export const ScoreChartLazy = dynamic(() => import("./ScoreChart").then((m) => m.ScoreChart), {
  ssr: false,
  loading: () => <div className="h-[280px] animate-pulse rounded-2xl bg-white/60" />,
});
