import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { saveQuestion } from "@/app/actions/teacher";
import { QuestionForm } from "@/components/teacher/QuestionForm";

export const metadata: Metadata = { title: "Thêm câu hỏi" };

export default async function NewQuestion() {
  await requireRole("TEACHER");
  const places = await db.place.findMany({ orderBy: [{ featured: "desc" }, { order: "asc" }], select: { id: true, name: true } });
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link href="/giao-vien/cau-hoi" className="text-sm font-bold text-brand-600 hover:underline">
        ← Ngân hàng câu hỏi
      </Link>
      <h1 className="section-bar text-2xl">Thêm câu hỏi</h1>
      <QuestionForm places={places} action={saveQuestion.bind(null, null)} />
    </div>
  );
}
