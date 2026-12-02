import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { fmtDate } from "@/lib/utils";
import { saveKnowledge } from "@/app/actions/admin";
import { KnowledgeForm } from "@/components/admin/KnowledgeForm";

export const metadata: Metadata = { title: "Sửa tri thức" };

export default async function EditKnowledge({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const [k, places] = await Promise.all([
    db.knowledgeChunk.findUnique({ where: { id } }),
    db.place.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!k) notFound();
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link href="/quan-tri/tri-thuc" className="text-sm font-bold text-brand-600 hover:underline">
        ← Tri thức cho Trợ lý AI
      </Link>
      <h1 className="section-bar text-2xl">Sửa đoạn tri thức</h1>
      <p className="text-sm text-brand-900/65">Cập nhật lần cuối: {fmtDate(k.updatedAt, true)}</p>
      <KnowledgeForm
        action={saveKnowledge.bind(null, k.id)}
        places={places}
        values={{ title: k.title, text: k.text, source: k.source ?? "", grade: k.grade, placeId: k.placeId }}
      />
    </div>
  );
}
