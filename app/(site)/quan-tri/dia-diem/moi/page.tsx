import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { savePlace } from "@/app/actions/admin";
import { EMPTY_PLACE, PlaceForm } from "@/components/admin/PlaceForm";

export const metadata: Metadata = { title: "Thêm địa điểm" };

export default async function NewPlace() {
  await requireRole("ADMIN");
  return (
    <div className="space-y-5">
      <Link href="/quan-tri/dia-diem" className="text-sm font-bold text-brand-600 hover:underline">
        ← Danh sách địa điểm
      </Link>
      <h1 className="section-bar text-2xl">Thêm địa điểm</h1>
      <p className="text-brand-900/75">Tạo thông tin trước; sau khi lưu, bạn sẽ được chuyển sang trang thêm ảnh 360°, điểm tương tác và ảnh tư liệu.</p>
      <PlaceForm values={EMPTY_PLACE} action={savePlace.bind(null, null)} isNew />
    </div>
  );
}
