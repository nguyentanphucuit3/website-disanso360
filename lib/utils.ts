import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Điểm thang 10, 1 chữ số thập phân, dấu phẩy kiểu Việt Nam */
export function fmtScore(v: number | null | undefined) {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return (Math.round(v * 10) / 10).toLocaleString("vi-VN", { maximumFractionDigits: 1 });
}

export function fmtPercent(v: number | null | undefined) {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return `${Math.round(v)}%`;
}

export function fmtDate(d: Date | string | null | undefined, withTime = false) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Ho_Chi_Minh",
  });
}

export function fmtDuration(sec: number) {
  if (!sec) return "0 phút";
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} phút`;
  return `${Math.floor(m / 60)} giờ ${m % 60} phút`;
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Câu hỏi phải nhìn bảng / hình / lược đồ trong sách mới làm được */
export function needsFigure(text: string) {
  return /(Bảng|Hình|[Ll]ược đồ|[Bb]iểu đồ|[Bb]ản đồ|[Ss]ơ đồ)\s*\d/.test(text);
}

export function avg(nums: (number | null | undefined)[]) {
  const v = nums.filter((n): n is number => typeof n === "number" && !Number.isNaN(n));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Mốc thời gian cách đây n ngày (dùng cho truy vấn thống kê) */
export function daysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000);
}

/** Ngày hiện tại theo giờ Việt Nam dạng yyyy-MM-dd (đặt tên tệp tải về) */
export function vnDateStamp(d = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
}
