"use client";

import dynamic from "next/dynamic";

// Bài làm nháp lưu trong trình duyệt nên chỉ dựng biểu mẫu ở phía trình duyệt
export const QuizFormLazy = dynamic(() => import("./QuizForm").then((m) => m.QuizForm), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-2xl bg-white/60" />,
});
