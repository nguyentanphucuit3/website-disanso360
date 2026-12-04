import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { SubNav } from "@/components/site/SubNav";

export const metadata: Metadata = { robots: { index: false } };

const ITEMS = [
  { href: "/quan-tri", label: "Tổng quan", exact: true },
  { href: "/quan-tri/ket-qua", label: "Kết quả học sinh" },
  { href: "/quan-tri/tai-khoan", label: "Tài khoản" },
  { href: "/quan-tri/lop", label: "Trường & lớp" },
  { href: "/quan-tri/dia-diem", label: "Địa điểm & ảnh 360°" },
  { href: "/quan-tri/tri-thuc", label: "Tri thức AI" },
  { href: "/quan-tri/phan-hoi", label: "Phản hồi" },
  { href: "/quan-tri/nhat-ki", label: "Nhật kí & sao lưu" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("ADMIN");
  return (
    <div className="space-y-6">
      <SubNav items={ITEMS} label="Khu quản trị" />
      {children}
    </div>
  );
}
