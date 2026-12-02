import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { assignmentFormData, getTeacherAssignment, toLocalInput } from "@/lib/teacher";
import { saveAssignment } from "@/app/actions/teacher";
import { AssignmentForm } from "@/components/teacher/AssignmentForm";

export const metadata: Metadata = { title: "Sửa nhiệm vụ" };

export default async function EditAssignment({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("TEACHER");
  const { id } = await params;
  const [a, data] = await Promise.all([getTeacherAssignment(user, id), assignmentFormData(user)]);
  if (!a) notFound();

  return (
    <div className="space-y-5">
      <Link href={`/giao-vien/nhiem-vu/${a.id}`} className="text-sm font-bold text-brand-600 hover:underline">
        ← {a.title}
      </Link>
      <h1 className="section-bar text-2xl">Sửa nhiệm vụ</h1>
      <AssignmentForm
        {...data}
        locked={a._count.submissions > 0}
        initial={{
          title: a.title,
          description: a.description ?? "",
          classId: a.classId,
          dueAt: toLocalInput(a.dueAt),
          isOpen: a.isOpen,
          places: a.places.map((p) => p.placeId),
          pre: a.questions.filter((q) => q.phase === "PRE").map((q) => q.questionId),
          post: a.questions.filter((q) => q.phase === "POST").map((q) => q.questionId),
        }}
        action={saveAssignment.bind(null, a.id)}
      />
    </div>
  );
}
