import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-11 w-11 drop-shadow", className)} aria-hidden>
      <defs>
        <linearGradient id="lg-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe27a" />
          <stop offset="1" stopColor="#f5b800" />
        </linearGradient>
      </defs>
      <path d="M32 8 8 20v5h48v-5z" fill="url(#lg-g)" />
      <rect x="13" y="28" width="6" height="20" rx="2" fill="url(#lg-g)" />
      <rect x="24" y="28" width="6" height="20" rx="2" fill="url(#lg-g)" />
      <rect x="35" y="28" width="6" height="20" rx="2" fill="url(#lg-g)" />
      <rect x="46" y="28" width="6" height="20" rx="2" fill="url(#lg-g)" />
      <rect x="8" y="50" width="48" height="6" rx="2" fill="url(#lg-g)" />
    </svg>
  );
}

export function Logo({ light = true, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-3" aria-label="Di sản số 360° – Trang chủ">
      <LogoMark />
      <span className="leading-tight">
        <span className={cn("block whitespace-nowrap text-xl font-extrabold tracking-wide sm:text-2xl xl:text-[1.7rem]", light ? "text-gold" : "text-gold-deep")}>
          DI SẢN SỐ 360°
        </span>
        {!compact && (
          <span className={cn("hidden text-xs font-medium sm:block lg:hidden xl:block", light ? "text-white/90" : "text-brand-700")}>
            Khám phá di sản – Kết nối tri thức – Học tập cùng AI
          </span>
        )}
      </span>
    </Link>
  );
}
