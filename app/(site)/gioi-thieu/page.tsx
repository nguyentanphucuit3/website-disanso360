import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Target, Lightbulb, Orbit, Bot, Brain, BarChart3, BookMarked, Camera, Compass } from "lucide-react";
import { schoolName, siteStats } from "@/lib/public-data";
import { TEAM, type Member } from "@/lib/team";
import { HuySvg } from "@/components/site/HuySvg";
import { MascotSvg } from "@/components/site/MascotSvg";

export const metadata: Metadata = {
  title: "Giới thiệu dự án & nhóm tác giả",
  description: "Dự án EduHeritage AI 360° – bảo tàng thực tế ảo tích hợp AI hỗ trợ học sinh THCS học Lịch sử, Địa lí và GDĐP Quảng Ngãi.",
};

const GOALS = [
  { icon: Orbit, title: "Số hoá di sản", text: "Chụp ảnh 360° tại bảo tàng, di tích; xây dựng hồ sơ hiện vật và tư liệu trong một hệ thống." },
  { icon: Bot, title: "Học cùng AI", text: "Trợ lý AI tra cứu tư liệu, gợi ý khi làm bài và giải thích lỗi sai – miễn phí, có dẫn nguồn." },
  { icon: Brain, title: "Học tập thích ứng", text: "Câu hỏi điều chỉnh theo năng lực: Cơ bản (<50%), Củng cố (50–79%), Nâng cao (≥80%)." },
  { icon: BarChart3, title: "Đo hiệu quả", text: "So sánh điểm trước – sau trải nghiệm, thời gian học, mức độ hài lòng theo từng lớp." },
];

function Person({ m }: { m: Member }) {
  return (
    <figure className="glass tile-3d overflow-hidden p-3 text-center">
      {m.character ? (
        <div className="relative flex aspect-[4/5] items-end justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-sky-100 via-white to-brand-100 pb-2">
          {m.character === "huy" ? (
            <HuySvg waving uid="gt-huy" className="h-[90%] w-auto" />
          ) : (
            <MascotSvg mouthOpen={false} waving uid="gt-luu" className="h-[90%] w-auto" />
          )}
        </div>
      ) : (
        m.photo && (
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
            <Image src={m.photo} alt={m.name ? `${m.role} ${m.name}` : m.role} fill sizes="(max-width: 640px) 90vw, 300px" className="object-cover object-top" />
          </div>
        )
      )}
      <figcaption className="mt-3">
        {m.name && <p className="text-lg font-extrabold text-brand-800">{m.name}</p>}
        <p className={m.name ? "text-sm text-brand-900/70" : "font-bold text-brand-800"}>{m.role}</p>
        {m.note && <p className="text-xs text-brand-900/60">{m.note}</p>}
      </figcaption>
    </figure>
  );
}

export default async function AboutPage() {
  const [school, { places, sceneCount: scenes, questionCount: questions }] = await Promise.all([schoolName(), siteStats()]);

  return (
    <div className="space-y-10">
      <section className="glass-blue px-5 py-8 sm:px-10 sm:py-10">
        <div className="relative grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-white/80">Dự án Khoa học kĩ thuật</p>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">
              EduHeritage AI 360° – <span className="text-gold">Bảo tàng thực tế ảo tích hợp AI</span>
            </h1>
            <p className="mt-4 text-white/90">
              Website giúp học sinh THCS (lớp 6–9) học Lịch sử, Địa lí và Giáo dục địa phương bằng cách tham quan di sản Quảng Ngãi qua ảnh
              360°, nghe thuyết minh, hỏi Trợ lý AI và làm thử thách tri thức. Thầy cô giao nhiệm vụ, chấm bài và theo dõi hiệu quả học tập
              của từng lớp.
            </p>
            <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
              {[
                { n: places, l: "địa điểm di sản" },
                { n: scenes, l: "cảnh 360° tự chụp" },
                { n: questions, l: "câu hỏi có nguồn" },
              ].map((s) => (
                <div key={s.l} className="glass-stat px-2 py-3">
                  <dd className="text-2xl font-extrabold text-gold-400">{s.n}</dd>
                  <dt className="text-xs text-white/85">{s.l}</dt>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-3xl ring-4 ring-white/40">
            <Image src={TEAM.groupPhoto} alt="Nhóm tác giả tại Bảo tàng Tổng hợp tỉnh Quảng Ngãi" fill priority sizes="(max-width: 1024px) 90vw, 384px" className="object-cover" />
          </div>
        </div>
      </section>

      <section aria-labelledby="muc-tieu" className="space-y-5">
        <h2 id="muc-tieu" className="section-bar text-xl sm:text-2xl">
          <Target className="mr-2 inline h-6 w-6" />
          Mục tiêu của dự án
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GOALS.map((g) => (
            <div key={g.title} className="glass p-5">
              <g.icon className="h-8 w-8 text-brand-600" />
              <h3 className="mt-3 text-lg font-extrabold text-brand-800">{g.title}</h3>
              <p className="mt-1 text-sm text-brand-900/80">{g.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="nhom-tac-gia" className="space-y-5">
        <h2 id="nhom-tac-gia" className="section-bar text-xl sm:text-2xl">
          <Camera className="mr-2 inline h-6 w-6" />
          Nhóm tác giả
        </h2>
        {school && <p className="text-brand-900/80">{school}</p>}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Person m={TEAM.teacher} />
          {TEAM.students.map((s, i) => (
            <Person key={i} m={s} />
          ))}
          <figure className="glass overflow-hidden p-3 text-center">
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
              <Image src={TEAM.classPhoto} alt="Cô giáo hướng dẫn cùng nhóm học sinh thực hiện" fill sizes="(max-width: 640px) 90vw, 300px" className="object-cover" />
            </div>
            <figcaption className="mt-3 font-bold text-brand-800">Cô trò cùng thực hiện dự án</figcaption>
          </figure>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {TEAM.activities.map((a) => (
            <figure key={a.src} className="glass overflow-hidden p-3">
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
                <Image src={a.src} alt={a.caption} fill sizes="(max-width: 768px) 90vw, 600px" className="object-cover" />
              </div>
              <figcaption className="mt-3 text-center font-bold text-brand-800">{a.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section aria-labelledby="cach-lam" className="glass grid gap-6 p-6 sm:p-8 lg:grid-cols-2">
        <div>
          <h2 id="cach-lam" className="flex items-center gap-2 text-xl font-extrabold text-brand-800">
            <Lightbulb className="h-6 w-6 text-gold-500" /> Cách nhóm thực hiện
          </h2>
          <ol className="mt-4 space-y-3 text-brand-900/85">
            <li>
              <strong>1. Khảo sát thực địa:</strong> nhóm đến Bảo tàng Tổng hợp tỉnh, Khu lưu niệm Thủ tướng Phạm Văn Đồng, Nhà tưởng
              niệm đồng chí Nguyễn Nghiêm, Nhà trưng bày Văn hoá Sa Huỳnh và làng Gò Cỏ để chụp ảnh 360° và ảnh hiện vật.
            </li>
            <li>
              <strong>2. Xây dựng tư liệu:</strong> trích nội dung, câu hỏi từ Tài liệu Giáo dục địa phương tỉnh Quảng Ngãi lớp 6–9, ghi
              rõ số trang để thầy cô kiểm tra.
            </li>
            <li>
              <strong>3. Lập trình website:</strong> trình xem 360° có điểm tương tác, trợ lý AI tra cứu tư liệu, học tập thích ứng, giao
              bài – chấm bài – thống kê.
            </li>
            <li>
              <strong>4. Thử nghiệm:</strong> học sinh làm bài trước và sau khi trải nghiệm, trả lời khảo sát; nhóm so sánh kết quả để đánh
              giá hiệu quả.
            </li>
          </ol>
        </div>
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-800">
            <BookMarked className="h-6 w-6 text-brand-600" /> Nguồn tư liệu
          </h2>
          <ul className="mt-4 space-y-2 text-brand-900/85">
            <li>• Tài liệu Giáo dục địa phương tỉnh Quảng Ngãi lớp 6, 7, 8, 9.</li>
            <li>• Ảnh 360° và ảnh hiện vật do nhóm tự chụp tại các địa điểm.</li>
            <li>• Thông tin trên bảng giới thiệu, nhãn hiện vật tại bảo tàng và di tích.</li>
          </ul>
          <p className="mt-4 rounded-2xl bg-white/70 p-4 text-sm text-brand-900/80">
            Nội dung do học sinh biên soạn với sự hướng dẫn của giáo viên. Nếu phát hiện thông tin chưa chính xác, em hãy gửi{" "}
            <Link href="/phan-hoi" className="font-bold text-brand-600 underline">
              phản hồi
            </Link>{" "}
            để nhóm sửa lại.
          </p>
          <Link href="/kham-pha" className="btn btn-gold btn-shine mt-5">
            <Compass className="h-5 w-5" /> Bắt đầu khám phá
          </Link>
        </div>
      </section>
    </div>
  );
}
