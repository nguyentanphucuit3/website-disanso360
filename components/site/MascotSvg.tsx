import { cn } from "@/lib/utils";

/** Nhân vật hoạt hình "Lưu" – hướng dẫn viên nhí, cùng Huy (vẽ bằng SVG, tự tạo) */
export function MascotSvg({
  mouthOpen,
  waving,
  uid = "na",
  className,
}: {
  mouthOpen: boolean;
  waving: boolean;
  /** tiền tố id cho gradient, để nhiều hình trên cùng một trang không dùng chung id */
  uid?: string;
  className?: string;
}) {
  const id = (name: string) => `${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  return (
    <svg viewBox="0 0 240 330" className={cn("mascot-bob", className)} role="img" aria-label="Nhân vật hướng dẫn viên Lưu">
      <defs>
        <linearGradient id={id("skin")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe3c8" />
          <stop offset="1" stopColor="#f8c9a0" />
        </linearGradient>
        <linearGradient id={id("hair")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a2620" />
          <stop offset="1" stopColor="#1e120e" />
        </linearGradient>
        <linearGradient id={id("shirt")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dfeaff" />
        </linearGradient>
        <linearGradient id={id("skirt")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f3f8f" />
          <stop offset="1" stopColor="#132a66" />
        </linearGradient>
        <linearGradient id={id("tab")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1460d4" />
          <stop offset="1" stopColor="#4aa3ff" />
        </linearGradient>
        <radialGradient id={id("shadow")}>
          <stop offset="0" stopColor="#0b2a5e" stopOpacity="0.35" />
          <stop offset="1" stopColor="#0b2a5e" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="120" cy="318" rx="70" ry="10" fill={url("shadow")} />

      {/* Chân và giày */}
      <rect x="96" y="262" width="16" height="44" rx="8" fill={url("skin")} />
      <rect x="128" y="262" width="16" height="44" rx="8" fill={url("skin")} />
      <path d="M88 306c0-6 6-9 14-9h10v13H92c-3 0-4-2-4-4z" fill="#123f88" />
      <path d="M152 306c0-6-6-9-14-9h-10v13h20c3 0 4-2 4-4z" fill="#123f88" />

      {/* Váy */}
      <path d="M82 232h76l14 40c1 4-2 7-6 7H74c-4 0-7-3-6-7z" fill={url("skirt")} />
      <path d="M100 236l-8 40M120 236v42M140 236l8 40" stroke="#0b2a5e" strokeOpacity=".35" strokeWidth="2" />

      {/* Tay trái cầm máy tính bảng 360° */}
      <path d="M78 176c-14 10-20 34-18 52" stroke={url("shirt")} strokeWidth="20" strokeLinecap="round" fill="none" />
      <g transform="rotate(-10 62 236)">
        <rect x="34" y="210" width="58" height="44" rx="8" fill={url("tab")} stroke="#fff" strokeWidth="3" />
        <text x="63" y="239" textAnchor="middle" fontSize="16" fontWeight="800" fill="#ffd54a" fontFamily="inherit">
          360°
        </text>
      </g>
      <circle cx="62" cy="230" r="9" fill={url("skin")} />

      {/* Thân áo trắng */}
      <path d="M80 170c0-12 18-20 40-20s40 8 40 20l4 66H76z" fill={url("shirt")} stroke="#c9d9f5" strokeWidth="1.5" />
      <path d="M120 152l-14 14 14 10 14-10z" fill="#e6eefc" />

      {/* Khăn quàng đỏ */}
      <path d="M104 160l16 14 16-14 4 6-14 12 10 30-8 3-8-26-8 26-8-3 10-30-14-12z" fill="#e11d2e" />
      <circle cx="120" cy="176" r="6" fill="#c81222" />

      {/* Tay phải vẫy chào */}
      <g className={waving ? "mascot-wave" : undefined} style={{ transformOrigin: "160px 176px" }}>
        <path d="M160 176c14-8 26-28 28-48" stroke={url("shirt")} strokeWidth="20" strokeLinecap="round" fill="none" />
        <circle cx="189" cy="122" r="11" fill={url("skin")} />
        <path d="M184 112v-8M190 111v-9M196 113v-7" stroke="#f8c9a0" strokeWidth="5" strokeLinecap="round" />
      </g>

      {/* Cổ */}
      <rect x="110" y="138" width="20" height="18" rx="6" fill={url("skin")} />

      {/* Tóc phía sau và hai bím */}
      <ellipse cx="120" cy="92" rx="66" ry="64" fill={url("hair")} />
      <path d="M58 104c-14 18-14 44-2 60 6-14 8-36 10-54z" fill={url("hair")} />
      <path d="M182 104c14 18 14 44 2 60-6-14-8-36-10-54z" fill={url("hair")} />
      <circle cx="62" cy="108" r="7" fill="#f5b800" />
      <circle cx="178" cy="108" r="7" fill="#f5b800" />

      {/* Mặt */}
      <ellipse cx="120" cy="100" rx="54" ry="52" fill={url("skin")} />
      <ellipse cx="66" cy="104" rx="8" ry="11" fill="#f8c9a0" />
      <ellipse cx="174" cy="104" rx="8" ry="11" fill="#f8c9a0" />

      {/* Mái tóc */}
      <path d="M66 86c4-34 30-50 56-50 28 0 50 16 54 48-14-4-26-14-32-26-10 14-30 24-52 26-10 1-18 2-26 2z" fill={url("hair")} />
      <path d="M150 44l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z" fill="#ffd54a" stroke="#d99a00" strokeWidth="1" />

      {/* Lông mày */}
      <path d="M90 84q10-6 20 0" stroke="#2b1b17" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M130 84q10-6 20 0" stroke="#2b1b17" strokeWidth="3" strokeLinecap="round" fill="none" />

      {/* Mắt (chớp) */}
      <g className="mascot-blink" style={{ transformOrigin: "120px 100px" }}>
        <ellipse cx="100" cy="100" rx="7" ry="9" fill="#1b1b2f" />
        <ellipse cx="140" cy="100" rx="7" ry="9" fill="#1b1b2f" />
        <circle cx="102.5" cy="96.5" r="2.6" fill="#fff" />
        <circle cx="142.5" cy="96.5" r="2.6" fill="#fff" />
      </g>

      {/* Má hồng */}
      <ellipse cx="86" cy="118" rx="9" ry="6" fill="#ff8fa3" opacity=".55" />
      <ellipse cx="154" cy="118" rx="9" ry="6" fill="#ff8fa3" opacity=".55" />

      {/* Miệng */}
      {mouthOpen ? (
        <g>
          <ellipse cx="120" cy="126" rx="10" ry="8" fill="#8f1d2c" />
          <ellipse cx="120" cy="130" rx="6" ry="3.5" fill="#ff7b8f" />
        </g>
      ) : (
        <path d="M108 122q12 12 24 0" stroke="#8f1d2c" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      )}
    </svg>
  );
}
