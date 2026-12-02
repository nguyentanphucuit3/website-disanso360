import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { saveKnowledge } from "@/app/actions/admin";
import { KnowledgeForm } from "@/components/admin/KnowledgeForm";

export const metadata: Metadata = { title: "Thêm tri thức" };

export default async function NewKnowledge({ searchParams }: { searchParams: Promise<{ "dia-diem"?: string }> }) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const places = await db.place.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link href="/quan-tri/tri-thuc" className="text-sm font-bold text-brand-600 hover:underline">
        ← Tri thức cho Trợ lý AI
      </Link>
      <h1 className="section-bar text-2xl">Thêm đoạn tri thức</h1>
      <KnowledgeForm
        action={saveKnowledge.bind(null, null)}
        places={places}
        values={{ title: "", text: "", source: "", grade: null, placeId: places.some((p) => p.id === sp["dia-diem"]) ? sp["dia-diem"]! : null }}
      />
    </div>
  );
}
