import Link from "next/link";
import { Info } from "lucide-react";
import { STATIC_NOTICE } from "@/lib/static-data";

/** Thông báo ở các trang cần cơ sở dữ liệu khi website chạy bản trưng bày */
export function StaticNotice({ children }: { children?: React.ReactNode }) {
  return (
    <div role="status" className="flex gap-3 rounded-2xl bg-gold-400/15 p-4 text-brand-900 ring-1 ring-gold-400/50">
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-500" />
      <div className="space-y-2 text-sm">
        <p className="font-semibold">{STATIC_NOTICE}</p>
        {children ?? (
          <p>
            Em vẫn có thể{" "}
            <Link href="/kham-pha" className="font-bold text-brand-600 underline">
              tham quan 360°
            </Link>
            , hỏi{" "}
            <Link href="/tro-ly-ai" className="font-bold text-brand-600 underline">
              Trợ lý AI
            </Link>{" "}
            và làm thử thách tại từng địa điểm.
          </p>
        )}
      </div>
    </div>
  );
}
