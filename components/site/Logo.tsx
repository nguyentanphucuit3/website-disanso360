import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SITE } from "@/lib/constants";

/**
 * Biểu tượng EduHeritage AI 360°: quyển sách mở màu vàng ghi "THCS PHỔ PHONG", vòng quỹ đạo trắng bao quanh.
 * `uid` đặt tiền tố cho id của gradient để nhiều biểu tượng trên cùng trang không lẫn nhau.
 * `detailed` thêm quầng sáng và quả cầu kính (dùng ở ảnh lớn trang chủ).
 */
export function LogoMark({ className, uid = "lm", detailed = false }: { className?: string; uid?: string; detailed?: boolean }) {
  const id = (s: string) => `${uid}-${s}`;
  const url = (s: string) => `url(#${id(s)})`;
  const orbit = detailed ? 2.5 : 6;
  return (
    <svg viewBox="0 14 200 150" className={cn("h-11 w-auto drop-shadow", className)} aria-hidden>
      <defs>
        <linearGradient id={id("pl")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6b8" />
          <stop offset="0.45" stopColor="#ffd84a" />
          <stop offset="1" stopColor="#f3b30c" />
        </linearGradient>
        <linearGradient id={id("pr")} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffeb8f" />
          <stop offset="0.5" stopColor="#ffcd2b" />
          <stop offset="1" stopColor="#eea708" />
        </linearGradient>
        <radialGradient id={id("gs")} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#fff8c4" />
          <stop offset="0.5" stopColor="#ffd23a" />
          <stop offset="1" stopColor="#d99a00" />
        </radialGradient>
        <radialGradient id={id("ws")} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#b9d6ff" />
        </radialGradient>
        <radialGradient id={id("halo")}>
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity="0.15" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        {/* nửa dưới của vòng quỹ đạo nằm trước quyển sách */}
        <clipPath id={id("front")}>
          <rect x="0" y="92" width="200" height="80" />
        </clipPath>
      </defs>

      {detailed && (
        <>
          <circle cx="100" cy="90" r="76" fill={url("halo")} />
          <circle cx="100" cy="90" r="66" fill="#ffffff" fillOpacity="0.07" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.2" />
        </>
      )}

      <g transform="rotate(-20 100 92)">
        <ellipse cx="100" cy="92" rx="90" ry="30" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth={orbit} />
      </g>

      {/* bìa sách */}
      <path d="M100 56C84 46 62 40 40 42V130C62 128 84 134 100 146Z" fill="#d99a00" />
      <path d="M100 56C116 46 138 40 160 42V130C138 128 116 134 100 146Z" fill="#c98a00" />
      {/* hai trang */}
      <path d="M100 50C85 40 65 34 46 36V122C65 120 85 126 100 136Z" fill={url("pl")} />
      <path d="M100 50C115 40 135 34 154 36V122C135 120 115 126 100 136Z" fill={url("pr")} />
      <path d="M46 36C65 34 85 40 100 50C115 40 135 34 154 36" fill="none" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="2" />
      <path d="M100 50V136" stroke="#b97f00" strokeOpacity="0.55" strokeWidth="1.5" />
      <g stroke="#1f63d6" strokeWidth="5.5" strokeLinecap="round">
        <path d="M60 49 88 56M60 60 88 67" />
        <path d="M112 56 140 49M112 67 140 60" />
      </g>
      {/* tên trường trên hai trang sách (nằm trên nửa trước của vòng quỹ đạo) */}
      <g fill="#1650c4" fontWeight="800" textAnchor="middle" style={{ fontFamily: "inherit" }}>
        <text x="100" y="88" fontSize="19" letterSpacing="0.5">
          THCS
        </text>
        <text x="100" y="105" fontSize="14">
          PHỔ PHONG
        </text>
      </g>

      <g transform="rotate(-20 100 92)">
        <ellipse cx="100" cy="92" rx="90" ry="30" fill="none" stroke="#ffffff" strokeWidth={orbit} clipPath={url("front")} />
        <circle cx="173.7" cy="74.8" r={detailed ? 8 : 11} fill={url("gs")} />
        <circle cx="15.4" cy="102.3" r={detailed ? 6.5 : 9} fill={url("ws")} />
      </g>
      <path d="M176 118V140M165 129H187" stroke="#ffd23a" strokeWidth={detailed ? 5 : 8} strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ uid = "logo" }: { uid?: string }) {
  return (
    <Link href="/" className="group flex shrink-0 items-center gap-1.5 min-[400px]:gap-2 sm:gap-3" aria-label={`${SITE.name} – Trang chủ`}>
      <Image
        src="/media/logo-truong.png"
        alt="Logo Trường THCS Phổ Phong"
        width={96}
        height={96}
        className="h-8 w-8 rounded-full bg-white shadow-[0_4px_12px_-4px_rgb(8_40_120/0.5)] ring-2 ring-white/70 min-[400px]:h-9 min-[400px]:w-9 sm:h-12 sm:w-12 xl:h-10 xl:w-10 2xl:h-12 2xl:w-12"
      />
      <LogoMark uid={uid} className="h-8 min-[400px]:h-9 sm:h-12 xl:h-10 2xl:h-12" />
      <span className="hidden h-8 w-px bg-white/35 sm:block" aria-hidden />
      <span className="whitespace-nowrap text-base font-extrabold tracking-tight text-gold min-[400px]:text-lg sm:text-2xl xl:text-lg 2xl:text-xl">
        {SITE.name}
      </span>
    </Link>
  );
}
