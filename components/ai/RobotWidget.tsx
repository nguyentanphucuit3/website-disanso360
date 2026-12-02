"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { RobotSvg } from "./RobotSvg";
import { ChatPanel } from "./ChatPanel";

/** Robot Trợ lý AI nổi ở góc phải màn hình */
export function RobotWidget() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  if (path.startsWith("/tro-ly-ai")) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      {open && (
        <div className="glass flex h-[min(34rem,75dvh)] w-[min(24rem,calc(100vw-2rem))] flex-col p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RobotSvg className="h-10 w-10" />
              <div>
                <p className="font-extrabold text-brand-800">Trợ lý Di sản AI</p>
                <p className="text-xs text-brand-600">Tra cứu từ kho tư liệu di sản Quảng Ngãi</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="rounded-full p-1.5 text-brand-700 hover:bg-brand-50" aria-label="Đóng trợ lý">
              <X className="h-5 w-5" />
            </button>
          </div>
          <ChatPanel className="min-h-0 flex-1" />
        </div>
      )}
      {!open && (
        <div className="flex items-end gap-2">
          <button
            onClick={() => setOpen(true)}
            className="btn btn-gold btn-shine hidden rounded-2xl px-4 py-2.5 text-sm sm:inline-flex"
            type="button"
          >
            Xin chào! Em cần AI hỗ trợ gì?
          </button>
          <button
            onClick={() => setOpen(true)}
            className="glass grid h-20 w-20 place-items-center rounded-3xl p-2 transition hover:scale-105"
            aria-label="Mở Trợ lý Di sản AI"
            type="button"
          >
            <RobotSvg className="h-16 w-16" />
          </button>
        </div>
      )}
    </div>
  );
}
