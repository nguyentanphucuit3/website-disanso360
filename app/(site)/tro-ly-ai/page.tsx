import type { Metadata } from "next";
import { BookOpenCheck, Landmark, Map, Users, ShieldCheck, Search } from "lucide-react";
import { db } from "@/lib/db";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { RobotSvg } from "@/components/ai/RobotSvg";

export const metadata: Metadata = {
  title: "Trợ lý Di sản AI",
  description: "Hỏi đáp kiến thức di sản, lịch sử, địa lí Quảng Ngãi; câu trả lời có dẫn nguồn tư liệu.",
};

const TOPICS = [
  { icon: Landmark, title: "Di tích & bảo tàng", q: "Bảo tàng Tổng hợp tỉnh Quảng Ngãi trưng bày những gì?" },
  { icon: Users, title: "Nhân vật lịch sử", q: "Đồng chí Nguyễn Nghiêm có vai trò gì trong phong trào năm 1930?" },
  { icon: Map, title: "Địa lí Quảng Ngãi", q: "Quảng Ngãi có những loại khoáng sản nào?" },
  { icon: BookOpenCheck, title: "Văn hoá – lễ hội", q: "Lễ Khao lề thế lính Hoàng Sa có ý nghĩa gì?" },
];

export default async function AssistantPage() {
  const [docs, places] = await Promise.all([db.knowledgeChunk.count(), db.place.count({ where: { status: "PUBLISHED" } })]);
  return (
    <div className="space-y-6">
      <header className="glass-blue px-5 py-7 sm:px-10">
        <div className="relative flex flex-col items-center gap-6 sm:flex-row">
          <RobotSvg className="robot-bob h-28 w-28 shrink-0" />
          <div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">
              Trợ lý <span className="text-gold">Di sản AI</span>
            </h1>
            <p className="mt-2 max-w-2xl text-white/90">
              Hỏi bất cứ điều gì về di sản, lịch sử, địa lí và văn hoá Quảng Ngãi. Trợ lý tìm trong {docs} đoạn tư liệu từ Tài liệu Giáo dục
              địa phương lớp 6–9 và hồ sơ {places} địa điểm, rồi ghi rõ nguồn để em kiểm tra lại.
            </p>
          </div>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1.7fr_1fr]">
        <section aria-label="Hỏi đáp với Trợ lý AI" className="glass p-3 sm:p-5">
          <ChatPanel className="h-[min(70vh,640px)]" />
        </section>
        <aside className="space-y-5">
          <section className="glass p-5" aria-labelledby="goi-y">
            <h2 id="goi-y" className="mb-3 text-lg font-extrabold text-brand-800">
              Em có thể hỏi về
            </h2>
            <ul className="space-y-3">
              {TOPICS.map((t) => (
                <li key={t.title} className="flex gap-3 rounded-2xl bg-white/70 p-3 ring-1 ring-white">
                  <t.icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                  <div>
                    <p className="font-bold text-brand-900">{t.title}</p>
                    <p className="text-sm text-brand-900/70">Ví dụ: “{t.q}”</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section className="glass p-5 text-sm text-brand-900/85" aria-labelledby="cach-tra-loi">
            <h2 id="cach-tra-loi" className="mb-2 flex items-center gap-2 text-lg font-extrabold text-brand-800">
              <Search className="h-5 w-5 text-brand-600" /> Trợ lý trả lời thế nào?
            </h2>
            <p>
              Trợ lý không bịa câu trả lời: nó tìm những đoạn tư liệu khớp nhất với câu hỏi, trích ý chính và gắn nguồn (tài liệu, số trang
              hoặc địa điểm). Nếu không tìm thấy, trợ lý sẽ nói rõ để em hỏi thầy cô.
            </p>
            <p className="mt-3 flex gap-2 rounded-xl bg-white/70 p-3">
              <ShieldCheck className="h-5 w-5 shrink-0 text-green-600" />
              Không cần nhập thông tin cá nhân khi hỏi. Hãy hỏi bằng tiếng Việt có dấu để trợ lý hiểu chính xác hơn.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
