import { cn } from "@/lib/utils";

/** Robot Trợ lý AI (SVG tự vẽ) */
export function RobotSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 140" className={cn("robot-bob", className)} aria-hidden>
      <defs>
        <linearGradient id="r-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d6e6ff" />
        </linearGradient>
        <linearGradient id="r-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#123f88" />
          <stop offset="1" stopColor="#0b2a5e" />
        </linearGradient>
        <linearGradient id="r-book" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1460d4" />
          <stop offset="1" stopColor="#4aa3ff" />
        </linearGradient>
      </defs>
      <line x1="60" y1="8" x2="60" y2="22" stroke="#8bb8f5" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="8" r="6" fill="#ffd54a" />
      <rect x="18" y="22" width="84" height="64" rx="26" fill="url(#r-body)" stroke="#b8d3fb" strokeWidth="2" />
      <rect x="28" y="34" width="64" height="40" rx="18" fill="url(#r-face)" />
      <ellipse className="robot-eye" cx="47" cy="54" rx="7" ry="8" fill="#5ff0ff" />
      <ellipse className="robot-eye" cx="73" cy="54" rx="7" ry="8" fill="#5ff0ff" />
      <path d="M52 66q8 6 16 0" stroke="#5ff0ff" strokeWidth="3" strokeLinecap="round" fill="none" />
      <rect x="10" y="44" width="10" height="20" rx="5" fill="#8bb8f5" />
      <rect x="100" y="44" width="10" height="20" rx="5" fill="#8bb8f5" />
      <rect x="32" y="88" width="56" height="42" rx="16" fill="url(#r-body)" stroke="#b8d3fb" strokeWidth="2" />
      <path d="M34 104l26 6 26-6v24l-26 6-26-6z" fill="url(#r-book)" stroke="#fff" strokeWidth="2" />
      <line x1="60" y1="110" x2="60" y2="134" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}
