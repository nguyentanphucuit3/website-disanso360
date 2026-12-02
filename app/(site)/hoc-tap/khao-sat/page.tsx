import type { Metadata } from "next";
import { ClipboardCheck } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { getStudentAssignment } from "@/lib/assignment";
import { SurveyForm } from "./SurveyForm";

export const metadata: Metadata = { title: "Khảo sát trải nghiệm" };

export default async function SurveyPage({ searchParams }: { searchParams: Promise<{ "nhiem-vu"?: string }> }) {
  const user = await requireRole("STUDENT");
  const { "nhiem-vu": aid } = await searchParams;
  const a = aid ? await getStudentAssignment(user, aid) : null;
  const existing = await db.surveyResponse.findFirst({
    where: { userId: user.id, assignmentId: a?.id ?? null },
    select: { q1: true, q2: true, q3: true, q4: true, q5: true, comment: true },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="glass-blue px-5 py-6 sm:px-7">
        <div className="relative">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold">
            <ClipboardCheck className="h-7 w-7 text-gold-400" /> Khảo sát trải nghiệm học tập
          </h1>
          <p className="mt-1 text-white/90">
            {a ? (
              <>
                Về nhiệm vụ <strong className="text-gold-400">{a.title}</strong>.{" "}
              </>
            ) : null}
            Em chọn mức độ đồng ý với từng ý dưới đây. Không có đúng sai – ý kiến của em giúp thầy cô và nhóm tác giả cải tiến website.
          </p>
          {existing && <p className="mt-2 text-sm font-semibold text-gold-400">Em đã làm khảo sát này; gửi lại sẽ cập nhật câu trả lời.</p>}
        </div>
      </header>
      <SurveyForm assignmentId={a?.id} initial={existing ?? undefined} />
    </div>
  );
}
