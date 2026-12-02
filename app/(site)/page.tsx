import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Scan,
  Bot,
  Brain,
  GraduationCap,
  BarChart3,
  ClipboardCheck,
  Compass,
  LogIn,
  MapPinned,
  Orbit,
  BookOpenCheck,
  Sparkles,
} from "lucide-react";
import { db } from "@/lib/db";
import { Mascot } from "@/components/site/Mascot";
import { PlaceCard } from "@/components/site/PlaceCard";

export const metadata: Metadata = {
  title: { absolute: "Di sản số 360° – Bảo tàng thực tế ảo di sản Quảng Ngãi" },
  description:
    "Tham quan di sản Quảng Ngãi bằng ảnh 360°, nghe thuyết minh, hỏi Trợ lý AI và làm thử thách tri thức Lịch sử, Địa lí, GDĐP lớp 6–9.",
  alternates: { canonical: "/" },
};

const FEATURES = [
  { icon: Scan, title: "Tham quan 360°", desc: "Xoay góc nhìn, bấm vào hiện vật để nghe thuyết minh", href: "/kham-pha" },
  { icon: Bot, title: "Trợ lý AI", desc: "Hỏi đáp kiến thức di sản, có dẫn nguồn tư liệu", href: "/tro-ly-ai" },
  { icon: Brain, title: "Thử thách tri thức", desc: "Câu hỏi điều chỉnh độ khó theo năng lực từng em", href: "/hoc-tap/thu-thach" },
  { icon: GraduationCap, title: "Lớp học số", desc: "Nhận nhiệm vụ của thầy cô, nộp bài trực tuyến", href: "/hoc-tap" },
  { icon: BarChart3, title: "Thống kê học tập", desc: "Theo dõi điểm, tiến bộ và mức năng lực", href: "/hoc-tap/ket-qua" },
  { icon: ClipboardCheck, title: "Đánh giá hiệu quả", desc: "So sánh trước – sau, khảo sát trải nghiệm", href: "/hoc-tap/khao-sat" },
];

const STEPS = [
  "Đăng nhập, chọn nhiệm vụ học tập",
  "Kiểm tra kiến thức đầu vào",
  "Tham quan di sản 360°, tìm hiểu hiện vật",
  "Học cùng Trợ lý AI, làm thử thách thích ứng",
  "Kiểm tra sau trải nghiệm và nộp bài",
  "Thầy cô chấm, nhận xét, thống kê tiến bộ",
];

export default async function HomePage() {
  const [places, sceneCount, questionCount, knowledgeCount] = await Promise.all([
    db.place.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ featured: "desc" }, { order: "asc" }],
      take: 6,
      include: { _count: { select: { scenes: true } } },
    }),
    db.scene.count(),
    db.question.count({ where: { isActive: true } }),
    db.knowledgeChunk.count(),
  ]);
  const placeTotal = await db.place.count({ where: { status: "PUBLISHED" } });

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="glass-blue px-5 py-8 sm:px-10 sm:py-12">
        <Image
          src="/media/places/bao-tang-tong-hop-quang-ngai/pano/sanh-trung-tam.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-25 mix-blend-luminosity"
        />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold ring-1 ring-white/30">
              <Sparkles className="h-4 w-4 text-gold-400" /> Bảo tàng thực tế ảo 360° tích hợp AI
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-5xl">
              Hành trình khám phá <span className="text-gold">di sản Quảng Ngãi</span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-white/90 sm:text-lg">
              Khám phá không gian 360°, tìm hiểu lịch sử, địa lí, văn hoá quê hương và chinh phục thử thách tri thức cùng Trợ lý AI –
              dành cho học sinh THCS lớp 6–9.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/kham-pha" className="btn btn-gold btn-shine text-base">
                <Compass className="h-5 w-5" /> Khám phá ngay
              </Link>
              <Link href="/hoc-tap" className="btn btn-ghost text-base">
                <LogIn className="h-5 w-5" /> Vào lớp học
              </Link>
            </div>
            <dl className="mt-8 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: MapPinned, n: placeTotal, l: "địa điểm" },
                { icon: Orbit, n: sceneCount, l: "cảnh 360°" },
                { icon: BookOpenCheck, n: questionCount, l: "câu hỏi" },
                { icon: Brain, n: knowledgeCount, l: "tư liệu AI" },
              ].map((s) => (
                <div key={s.l} className="rounded-2xl bg-white/12 px-3 py-2.5 text-center ring-1 ring-white/25 backdrop-blur">
                  <s.icon className="mx-auto h-5 w-5 text-gold-400" />
                  <dd className="mt-1 text-xl font-extrabold">{s.n}</dd>
                  <dt className="text-xs text-white/85">{s.l}</dt>
                </div>
              ))}
            </dl>
          </div>
          <Mascot />
        </div>
      </section>

      {/* Địa điểm */}
      <section aria-labelledby="kham-pha-di-san" className="space-y-5">
        <h2 id="kham-pha-di-san" className="section-bar text-xl sm:text-2xl">
          Khám phá di sản
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((p, i) => (
            <PlaceCard
              key={p.id}
              priority={i < 3}
              p={{ ...p, sceneCount: p._count.scenes }}
            />
          ))}
        </div>
        <div className="text-center">
          <Link href="/kham-pha" className="btn btn-primary btn-shine">
            Xem tất cả {placeTotal} địa điểm di sản
          </Link>
        </div>
      </section>

      {/* Tính năng */}
      <section aria-labelledby="hoc-tap-ai" className="space-y-5">
        <h2 id="hoc-tap-ai" className="section-bar text-xl sm:text-2xl">
          Học tập thông minh cùng AI
        </h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Link key={f.title} href={f.href} className="glass tile-3d flex flex-col items-center px-4 py-6 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-white to-brand-100 text-brand-600 shadow-lg ring-1 ring-white">
                <f.icon className="h-8 w-8" />
              </span>
              <h3 className="mt-3 text-base font-extrabold text-brand-800 sm:text-lg">{f.title}</h3>
              <p className="mt-1 hidden text-sm text-brand-900/75 sm:block">{f.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Quy trình */}
      <section aria-labelledby="quy-trinh" className="glass p-6 sm:p-8">
        <h2 id="quy-trinh" className="text-center text-2xl font-extrabold text-brand-800">
          Quy trình học tập của học sinh
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-start gap-3 rounded-2xl bg-white/70 p-4 ring-1 ring-white">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-400 text-lg font-extrabold text-gold-400 shadow">
                {i + 1}
              </span>
              <span className="pt-1.5 font-semibold text-brand-900">{s}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
