import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { assignmentFormData } from "@/lib/teacher";
import { saveAssignment } from "@/app/actions/teacher";
import { AssignmentForm } from "@/components/teacher/AssignmentForm";

export const metadata: Metadata = { title: "Giao nhiệm vụ mới" };

export default async function NewAssignment() {
  const user = await requireRole("TEACHER");
  const data = await assignmentFormData(user);
  return (
    <div className="space-y-5">
      <Link href="/giao-vien/nhiem-vu" className="text-sm font-bold text-brand-600 hover:underline">
        ← Danh sách nhiệm vụ
      </Link>
      <h1 className="section-bar text-2xl">Giao nhiệm vụ mới</h1>
      {data.classes.length === 0 ? (
        <p className="glass p-6 text-center">Thầy cô chưa được phân công lớp nào nên chưa giao được nhiệm vụ.</p>
      ) : (
        <AssignmentForm {...data} action={saveAssignment.bind(null, null)} />
      )}
    </div>
  );
}
