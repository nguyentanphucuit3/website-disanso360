import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Check, CheckCheck, RotateCcw } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { FEEDBACK_CATEGORIES, ROLE_LABEL } from "@/lib/constants";
import { groupFeedback } from "@/lib/ai";
import { cn, fmtDate } from "@/lib/utils";
import { setFeedbackStatus } from "@/app/actions/admin";

export const metadata: Metadata = { title: "Phản hồi" };

const PER = 30;
const STATUS = { moi: "Mới", "da-xem": "Đã xem", "da-xu-ly": "Đã xử lí" } as const;
const STATUS_STYLE = { moi: "bg-gold-300/50 text-[#6b4e00]", "da-xem": "bg-brand-50 text-brand-800", "da-xu-ly": "bg-green-50 text-green-800" } as const;
type SP = { "trang-thai"?: string; loai?: string; trang?: string };

export default async function AdminFeedback({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const status = sp["trang-thai"] && sp["trang-thai"] in STATUS ? sp["trang-thai"] : sp["trang-thai"] === "tat-ca" ? undefined : "chua-xong";
  const page = Math.max(1, Number(sp.trang) || 1);
  const where: Prisma.FeedbackWhereInput = {
    ...(status === "chua-xong" ? { status: { not: "da-xu-ly" } } : status ? { status } : {}),
    ...(sp.loai && sp.loai in FEEDBACK_CATEGORIES ? { category: sp.loai } : {}),
  };
  const [counts, total, items, recent] = await Promise.all([
    db.feedback.groupBy({ by: ["status"], _count: true }),
    db.feedback.count({ where }),
    db.feedback.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { user: { select: { fullName: true, role: true, class: { select: { name: true } } } } } }),
    db.feedback.findMany({ orderBy: { createdAt: "desc" }, take: 300, select: { message: true } }),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const groups = groupFeedback(recent.map((r) => r.message));
  const pages = Math.max(1, Math.ceil(total / PER));
  const link = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/quan-tri/phan-hoi${p.size ? `?${p}` : ""}`;
  };
  const tabs = [
    { key: undefined, label: `Chưa xử lí (${count("moi") + count("da-xem")})`, active: status === "chua-xong" },
    { key: "moi", label: `Mới (${count("moi")})`, active: status === "moi" },
    { key: "da-xu-ly", label: `Đã xử lí (${count("da-xu-ly")})`, active: status === "da-xu-ly" },
    { key: "tat-ca", label: "Tất cả", active: status === undefined },
  ];

  return (
    <div className="space-y-5">
      <h1 className="section-bar text-2xl">Phản hồi từ người dùng</h1>

      {groups.length > 0 && (
        <section aria-labelledby="nhom" className="glass p-5">
          <h2 id="nhom" className="mb-3 font-extrabold text-brand-800">
            Nhóm chủ đề (300 phản hồi gần nhất, tự động gom theo từ khoá)
          </h2>
          <ul className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <li key={g.name} className="chip">
                {g.name}: <strong>{g.items.length}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Lọc theo trạng thái" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <Link key={t.label} href={link({ "trang-thai": t.key, trang: undefined })} aria-current={t.active ? "page" : undefined} className={cn("chip", t.active ? "bg-brand-600 text-white" : "hover:bg-white")}>
              {t.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Lọc theo loại" className="flex flex-wrap gap-2 text-sm">
          <Link href={link({ loai: undefined, trang: undefined })} className={cn("font-semibold hover:underline", !sp.loai ? "text-brand-800" : "text-brand-600")}>
            Mọi loại
          </Link>
          {Object.entries(FEEDBACK_CATEGORIES).map(([k, v]) => (
            <Link key={k} href={link({ loai: k, trang: undefined })} className={cn("font-semibold hover:underline", sp.loai === k ? "text-brand-800 underline" : "text-brand-600")}>
              {v}
            </Link>
          ))}
        </nav>
      </div>

      <ul className="space-y-3">
        {items.map((f) => {
          const s = (f.status in STATUS ? f.status : "moi") as keyof typeof STATUS;
          return (
            <li key={f.id} className="glass space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className={cn("chip", STATUS_STYLE[s])}>{STATUS[s]}</span>
                <span className="chip">{FEEDBACK_CATEGORIES[f.category] ?? f.category}</span>
                <span className="font-semibold text-brand-900">
                  {f.user ? `${f.user.fullName} (${ROLE_LABEL[f.user.role]}${f.user.class ? ` ${f.user.class.name}` : ""})` : "Khách"}
                </span>
                <span className="text-brand-900/60">{fmtDate(f.createdAt, true)}</span>
              </div>
              <p className="whitespace-pre-line text-brand-950">{f.message}</p>
              <div className="flex flex-wrap gap-2">
                {s === "moi" && (
                  <form action={setFeedbackStatus.bind(null, f.id, "da-xem")}>
                    <button className="btn btn-ghost btn-sm">
                      <Check className="h-4 w-4" /> Đánh dấu đã xem
                    </button>
                  </form>
                )}
                {s !== "da-xu-ly" ? (
                  <form action={setFeedbackStatus.bind(null, f.id, "da-xu-ly")}>
                    <button className="btn btn-primary btn-sm">
                      <CheckCheck className="h-4 w-4" /> Đã xử lí xong
                    </button>
                  </form>
                ) : (
                  <form action={setFeedbackStatus.bind(null, f.id, "da-xem")}>
                    <button className="btn btn-ghost btn-sm">
                      <RotateCcw className="h-4 w-4" /> Mở lại
                    </button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {items.length === 0 && <p className="glass p-5 text-brand-900/70">Không có phản hồi nào ở mục này.</p>}
      {pages > 1 && (
        <nav aria-label="Phân trang" className="flex items-center justify-center gap-2">
          {page > 1 && (
            <Link href={link({ trang: String(page - 1) })} className="btn btn-ghost btn-sm">
              ← Trước
            </Link>
          )}
          <span className="text-sm font-semibold">
            Trang {page}/{pages}
          </span>
          {page < pages && (
            <Link href={link({ trang: String(page + 1) })} className="btn btn-ghost btn-sm">
              Sau →
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
