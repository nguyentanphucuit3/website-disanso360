import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { saveQuestion } from "@/app/actions/teacher";
import { QuestionForm } from "@/components/teacher/QuestionForm";

export const metadata: Metadata = { title: "Sửa câu hỏi" };

export default async function EditQuestion({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("TEACHER");
  const { id } = await params;
  const [q, places] = await Promise.all([
    db.question.findUnique({ where: { id } }),
    db.place.findMany({ orderBy: [{ featured: "desc" }, { order: "asc" }], select: { id: true, name: true } }),
  ]);
  if (!q) notFound();
  const editable = user.role === "ADMIN" || q.createdById === user.id;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link href="/giao-vien/cau-hoi" className="text-sm font-bold text-brand-600 hover:underline">
        ← Ngân hàng câu hỏi
      </Link>
      <h1 className="section-bar text-2xl">Sửa câu hỏi</h1>
      {editable ? (
        <QuestionForm
          places={places}
          initial={{
            type: q.type,
            text: q.text,
            options: q.options,
            answerIndex: q.answerIndex,
            explanation: q.explanation,
            rubric: q.rubric,
            points: q.points,
            level: q.level,
            grade: q.grade,
            subject: q.subject,
            placeId: q.placeId,
            source: q.source,
          }}
          action={saveQuestion.bind(null, q.id)}
        />
      ) : (
        <p className="glass p-6">Câu hỏi này lấy từ tài liệu GDĐP hoặc do giáo viên khác tạo nên thầy cô không sửa được. Thầy cô có thể tạo câu hỏi mới tương tự.</p>
      )}
    </div>
  );
}
