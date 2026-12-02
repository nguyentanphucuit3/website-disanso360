import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { SubNav } from "@/components/site/SubNav";

export const metadata: Metadata = { robots: { index: false } };

const ITEMS = [
  { href: "/giao-vien", label: "Tổng quan", exact: true },
  { href: "/giao-vien/nhiem-vu", label: "Nhiệm vụ" },
  { href: "/giao-vien/cham-bai", label: "Chấm bài" },
  { href: "/giao-vien/thong-ke", label: "Thống kê lớp" },
  { href: "/giao-vien/cau-hoi", label: "Ngân hàng câu hỏi" },
];

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  await requireRole("TEACHER");
  return (
    <div className="space-y-6">
      <SubNav items={ITEMS} label="Khu giáo viên" />
      {children}
    </div>
  );
}
