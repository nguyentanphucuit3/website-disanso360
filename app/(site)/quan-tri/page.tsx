import type { Metadata } from "next";
import Link from "next/link";
import { BookOpenCheck, Bot, Brain, Camera, ClipboardList, GraduationCap, MapPinned, MessageSquareWarning, School, Users } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { daysAgo, fmtDate } from "@/lib/utils";
import { AUDIT_LABEL } from "@/lib/constants";

export const metadata: Metadata = { title: "Quản trị" };

export default async function AdminHome() {
  const user = await requireRole("ADMIN");
  const week = daysAgo(7);
  const [roles, places, scenes, hotspots, media, questions, knowledge, assignments, submissions, aiWeek, activeWeek, feedbackNew, school, logs] = await Promise.all([
    db.user.groupBy({ by: ["role"], where: { isActive: true }, _count: true }),
    db.place.count(),
    db.scene.count(),
    db.hotspot.count(),
    db.media.count(),
    db.question.count({ where: { isActive: true } }),
    db.knowledgeChunk.count(),
    db.assignment.count(),
    db.submission.count({ where: { submittedAt: { not: null } } }),
    db.activityEvent.count({ where: { type: "AI_ASK", createdAt: { gte: week } } }),
    db.user.count({ where: { lastLoginAt: { gte: week } } }),
    db.feedback.count({ where: { status: "moi" } }),
    db.school.findFirst({ orderBy: { createdAt: "asc" }, select: { name: true } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: { select: { fullName: true } } } }),
  ]);
  const role = (r: string) => roles.find((x) => x.role === r)?._count ?? 0;

  const tiles = [
    { icon: GraduationCap, label: "Học sinh", value: role("STUDENT"), href: "/quan-tri/tai-khoan?vai-tro=STUDENT" },
    { icon: Users, label: "Giáo viên", value: role("TEACHER"), href: "/quan-tri/tai-khoan?vai-tro=TEACHER" },
    { icon: MapPinned, label: "Địa điểm", value: places, href: "/quan-tri/dia-diem" },
    { icon: Camera, label: "Cảnh 360° · điểm tương tác", value: `${scenes} · ${hotspots}`, href: "/quan-tri/dia-diem" },
    { icon: BookOpenCheck, label: "Câu hỏi đang dùng", value: questions, href: "/giao-vien/cau-hoi" },
    { icon: Brain, label: "Đoạn tri thức cho AI", value: knowledge, href: "/quan-tri/tri-thuc" },
    { icon: ClipboardList, label: "Nhiệm vụ · bài đã nộp", value: `${assignments} · ${submissions}`, href: "/giao-vien/nhiem-vu" },
    { icon: Bot, label: "Câu hỏi AI (7 ngày)", value: aiWeek, href: "/quan-tri/nhat-ki" },
  ];

  return (
    <div className="space-y-8">
      <section className="glass-blue px-5 py-7 sm:px-8">
        <div className="relative">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-white/80">
            <School className="h-4 w-4" /> {school?.name ?? "Chưa đặt tên trường"}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold">
            Quản trị <span className="text-gold">EduHeritage AI 360°</span>
          </h1>
          <p className="mt-2 text-white/90">
            Xin chào {user.fullName}. {activeWeek} người đăng nhập trong 7 ngày qua, {media} ảnh tư liệu trong kho.
          </p>
          {feedbackNew > 0 && (
            <Link href="/quan-tri/phan-hoi" className="btn btn-gold btn-sm mt-4">
              <MessageSquareWarning className="h-4 w-4" /> {feedbackNew} phản hồi mới
            </Link>
          )}
        </div>
      </section>

      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.label}>
            <Link href={t.href} className="glass tile-3d flex h-full flex-col gap-1 p-4">
              <t.icon className="h-6 w-6 text-brand-600" />
              <span className="text-2xl font-extrabold text-brand-800">{t.value}</span>
              <span className="text-sm font-semibold text-brand-900/70">{t.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="nhat-ki" className="glass p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="nhat-ki" className="text-lg font-extrabold text-brand-800">
            Hoạt động quản trị gần đây
          </h2>
          <Link href="/quan-tri/nhat-ki" className="text-sm font-bold text-brand-600 hover:underline">
            Xem tất cả →
          </Link>
        </div>
        {logs.length === 0 ? (
          <p className="text-sm text-brand-900/70">Chưa có hoạt động.</p>
        ) : (
          <ul className="divide-y divide-brand-100 text-sm">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  <strong className="text-brand-900">{l.user?.fullName ?? "Hệ thống"}</strong> · {AUDIT_LABEL[l.action] ?? l.action.replace(/-/g, " ")}
                </span>
                <span className="text-brand-900/60">{fmtDate(l.createdAt, true)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
