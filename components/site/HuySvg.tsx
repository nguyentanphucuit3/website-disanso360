import { cn } from "@/lib/utils";

/** Nhân vật hoạt hình "Huy" – bạn đồng hành của Lưu (vẽ bằng SVG, tự tạo) */
export function HuySvg({
  mouthOpen = false,
  waving = false,
  uid = "huy",
  className,
}: {
  mouthOpen?: boolean;
  waving?: boolean;
  /** tiền tố id cho gradient, để nhiều hình trên cùng một trang không dùng chung id */
  uid?: string;
  className?: string;
}) {
  const id = (name: string) => `${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  return (
    <svg viewBox="0 0 240 330" className={cn("mascot-bob", className)} role="img" aria-label="Nhân vật Huy">
      <defs>
        <linearGradient id={id("skin")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffdcbc" />
          <stop offset="1" stopColor="#f2bd90" />
        </linearGradient>
        <linearGradient id={id("hair")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c1d18" />
          <stop offset="1" stopColor="#140c09" />
        </linearGradient>
        <linearGradient id={id("shirt")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dfeaff" />
        </linearGradient>
        <linearGradient id={id("pants")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f3f8f" />
          <stop offset="1" stopColor="#132a66" />
        </linearGradient>
        <radialGradient id={id("lens")} cx="0.35" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#9fd4ff" stopOpacity="0.75" />
        </radialGradient>
        <radialGradient id={id("shadow")}>
          <stop offset="0" stopColor="#0b2a5e" stopOpacity="0.35" />
          <stop offset="1" stopColor="#0b2a5e" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="120" cy="318" rx="70" ry="10" fill={url("shadow")} />

      {/* Quần dài và giày */}
      <path d="M90 228h60l-2 76h-20l-8-52-8 52H92z" fill={url("pants")} />
      <path d="M120 236v14" stroke="#0b2a5e" strokeOpacity=".4" strokeWidth="2" />
      <path d="M84 308c0-7 7-10 15-10h14v14H88c-3 0-4-2-4-4z" fill="#26313f" />
      <path d="M156 308c0-7-7-10-15-10h-14v14h25c3 0 4-2 4-4z" fill="#26313f" />
      <path d="M86 310h27M127 310h27" stroke="#fff" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" />

      {/* Tay trái cầm kính lúp */}
      <path d="M80 176c-8 8-12 18-13 30" stroke={url("shirt")} strokeWidth="21" strokeLinecap="round" fill="none" />
      <path d="M67 208c-2 8-4 14-7 20" stroke={url("skin")} strokeWidth="14" strokeLinecap="round" fill="none" />
      <path d="M58 228L44 198" stroke="#8b5a2b" strokeWidth="7" strokeLinecap="round" />
      <circle cx="38" cy="180" r="19" fill={url("lens")} stroke="#f5b800" strokeWidth="5" />
      <path d="M28 172q5-8 13-8" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="59" cy="229" r="9" fill={url("skin")} />

      {/* Thân áo sơ mi trắng */}
      <path d="M80 170c0-12 18-20 40-20s40 8 40 20l4 64H76z" fill={url("shirt")} stroke="#c9d9f5" strokeWidth="1.5" />
      <path d="M120 152l-14 14 14 10 14-10z" fill="#e6eefc" />
      <circle cx="120" cy="214" r="2.2" fill="#c9d9f5" />
      <circle cx="120" cy="226" r="2.2" fill="#c9d9f5" />
      {/* Túi áo có huy hiệu */}
      <path d="M134 190h18v16c0 2-2 4-4 4h-10c-2 0-4-2-4-4z" fill="none" stroke="#c9d9f5" strokeWidth="1.5" />
      <circle cx="143" cy="186" r="6" fill="#e11d2e" />
      <path d="M143 182l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z" fill="#ffd54a" />

      {/* Khăn quàng đỏ */}
      <path d="M104 160l16 14 16-14 4 6-14 12 10 30-8 3-8-26-8 26-8-3 10-30-14-12z" fill="#e11d2e" />
      <circle cx="120" cy="176" r="6" fill="#c81222" />

      {/* Tay phải vẫy chào */}
      <g className={waving ? "mascot-wave" : undefined} style={{ transformOrigin: "160px 176px" }}>
        <path d="M160 176c8-4 14-10 18-18" stroke={url("shirt")} strokeWidth="21" strokeLinecap="round" fill="none" />
        <path d="M178 158c5-10 8-20 10-30" stroke={url("skin")} strokeWidth="14" strokeLinecap="round" fill="none" />
        <circle cx="189" cy="122" r="11" fill={url("skin")} />
        <path d="M184 112v-8M190 111v-9M196 113v-7" stroke="#f2bd90" strokeWidth="5" strokeLinecap="round" />
      </g>

      {/* Cổ */}
      <rect x="110" y="138" width="20" height="18" rx="6" fill={url("skin")} />

      {/* Tóc phía sau */}
      <ellipse cx="120" cy="90" rx="58" ry="52" fill={url("hair")} />

      {/* Mặt và tai */}
      <ellipse cx="120" cy="102" rx="52" ry="50" fill={url("skin")} />
      <ellipse cx="68" cy="106" rx="8" ry="11" fill="#f2bd90" />
      <ellipse cx="172" cy="106" rx="8" ry="11" fill="#f2bd90" />

      {/* Tóc ngắn, mái lởm chởm và chỏm tóc dựng */}
      <path
        d="M64 100c-8-42 20-66 56-66 38 0 64 24 58 64-5-9-11-15-19-19 1 8-3 14-7 16-5-10-13-17-24-20 2 8-2 14-7 16-6-8-16-13-28-13 1 7-3 12-9 14-3-4-7-7-10-9-4 5-8 11-10 17z"
        fill={url("hair")}
      />
      <path d="M115 44c-5-11-1-21 11-26-2 8 0 16 5 21z" fill={url("hair")} />

      {/* Lông mày */}
      <path d="M89 86q11-5 21-1" stroke="#22140f" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M130 85q10-4 21 1" stroke="#22140f" strokeWidth="4" strokeLinecap="round" fill="none" />

      {/* Mắt (chớp) */}
      <g className="mascot-blink" style={{ transformOrigin: "120px 102px" }}>
        <ellipse cx="100" cy="102" rx="6.5" ry="8.5" fill="#1b1b2f" />
        <ellipse cx="140" cy="102" rx="6.5" ry="8.5" fill="#1b1b2f" />
        <circle cx="102.5" cy="98.5" r="2.4" fill="#fff" />
        <circle cx="142.5" cy="98.5" r="2.4" fill="#fff" />
      </g>

      {/* Má */}
      <ellipse cx="86" cy="120" rx="8" ry="5" fill="#ff8fa3" opacity=".35" />
      <ellipse cx="154" cy="120" rx="8" ry="5" fill="#ff8fa3" opacity=".35" />

      {/* Miệng */}
      {mouthOpen ? (
        <g>
          <ellipse cx="120" cy="128" rx="10" ry="8" fill="#8f1d2c" />
          <ellipse cx="120" cy="132" rx="6" ry="3.5" fill="#ff7b8f" />
        </g>
      ) : (
        <g>
          <path d="M106 122q14 14 28 0z" fill="#8f1d2c" />
          <path d="M109 123.5h22" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
