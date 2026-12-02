import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { SubNav } from "@/components/site/SubNav";

export const metadata: Metadata = { robots: { index: false } };

const ITEMS = [
  { href: "/hoc-tap", label: "Nhiệm vụ của em", exact: true },
  { href: "/hoc-tap/thu-thach", label: "Thử thách tri thức" },
  { href: "/hoc-tap/ket-qua", label: "Kết quả học tập" },
  { href: "/hoc-tap/khao-sat", label: "Khảo sát" },
];

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  await requireRole("STUDENT");
  return (
    <div className="space-y-6">
      <SubNav items={ITEMS} label="Khu học tập" />
      {children}
    </div>
  );
}
