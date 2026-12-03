import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareHeart, ClipboardCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { StaticNotice } from "@/components/site/StaticNotice";
import { staticMode } from "@/lib/static-data";
import { FeedbackForm } from "./FeedbackForm";

export const metadata: Metadata = {
  title: "Gửi phản hồi",
  description: "Góp ý, báo lỗi hoặc đề xuất thêm địa điểm di sản cho website EduHeritage AI 360°.",
};

export default async function FeedbackPage() {
  const session = await getSession();
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-6 md:grid-cols-[1.4fr_1fr]">
      <section className="glass p-6 sm:p-8">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-brand-800 sm:text-3xl">
          <MessageSquareHeart className="h-7 w-7 text-brand-600" /> Gửi phản hồi
        </h1>
        <p className="mb-6 mt-2 text-brand-900/80">
          Mọi ý kiến của em giúp nhóm hoàn thiện website. Em có thể báo lỗi, góp ý giao diện, nội dung, hoặc đề xuất thêm địa điểm di sản
          ở Quảng Ngãi.
        </p>
        {staticMode() ? (
          <StaticNotice>
            <p>Bản trưng bày chưa nhận phản hồi qua website. Em hãy báo trực tiếp cho nhóm tác giả nhé.</p>
          </StaticNotice>
        ) : (
          <FeedbackForm />
        )}
      </section>
      <aside className="glass-blue p-6">
        <div className="relative space-y-3">
          <ClipboardCheck className="h-9 w-9 text-gold-400" />
          <h2 className="text-xl font-extrabold">Khảo sát sau trải nghiệm</h2>
          <p className="text-sm text-white/90">
            Nếu em đang tham gia lớp học trên website, hãy làm phiếu khảo sát 5 câu để nhóm đánh giá hiệu quả học tập.
          </p>
          <Link href={session ? "/hoc-tap/khao-sat" : "/dang-nhap?next=/hoc-tap/khao-sat"} className="btn btn-gold btn-sm">
            Làm khảo sát
          </Link>
        </div>
      </aside>
    </div>
  );
}
