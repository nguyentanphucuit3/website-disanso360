import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Download, Lightbulb, Trash2, XCircle } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { classOptions } from "@/lib/name-entry";
import { choiceText, loadAnswers } from "@/lib/student-results";
import { cn, fmtDate, fmtPercent, fmtScore } from "@/lib/utils";
import { clearPractice, deleteStudent, updateStudent } from "@/app/actions/results";
import { ActionForm } from "@/components/site/ActionForm";
import { ConfirmButton } from "@/components/site/ConfirmButton";

export const metadata: Metadata = { title: "Kết quả của học sinh" };

const STATUS = { IN_PROGRESS: "Đang làm", SUBMITTED: "Đã nộp", GRADED: "Đã chấm" } as const;

const pctChip = (pct: number) =>
  cn("chip", pct >= 80 ? "bg-green-50 text-green-700" : pct >= 50 ? "bg-gold-300/30 text-[#6b4e00]" : "bg-orange-50 text-orange-700");

export default async function StudentResult({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const u = await db.user.findUnique({
    where: { id },
    select: { id: true, fullName: true, username: true, role: true, nameOnly: true, isActive: true, classId: true, createdAt: true, lastLoginAt: true, class: { select: { name: true } } },
  });
  if (!u || u.role !== "STUDENT") notFound();

  const [classes, byPlace, lastByPlace, hints, submissions, answers] = await Promise.all([
    classOptions(),
    db.answer.groupBy({ by: ["placeId", "isCorrect"], where: { studentId: id, phase: "PRACTICE" }, _count: { _all: true } }),
    db.answer.groupBy({ by: ["placeId"], where: { studentId: id, phase: "PRACTICE" }, _max: { createdAt: true } }),
    db.answer.count({ where: { studentId: id, phase: "PRACTICE", usedHint: true } }),
    db.submission.findMany({
      where: { studentId: id },
      orderBy: { startedAt: "desc" },
      select: { id: true, status: true, preScore: true, postScore: true, submittedAt: true, startedAt: true, assignment: { select: { title: true } } },
    }),
    loadAnswers([id], 100),
  ]);

  const placeIds = [...new Set(byPlace.map((r) => r.placeId).filter((x): x is string => !!x))];
  const placeNames = new Map((await db.place.findMany({ where: { id: { in: placeIds } }, select: { id: true, name: true } })).map((p) => [p.id, p.name]));
  const last = new Map(lastByPlace.map((r) => [r.placeId, r._max.createdAt]));
  const perPlace = new Map<string | null, { total: number; right: number }>();
  for (const r of byPlace) {
    const s = perPlace.get(r.placeId) ?? { total: 0, right: 0 };
    s.total += r._count._all;
    if (r.isCorrect) s.right += r._count._all;
    perPlace.set(r.placeId, s);
  }
  const places = [...perPlace.entries()]
    .map(([placeId, s]) => ({ placeId, name: placeId ? (placeNames.get(placeId) ?? "Địa điểm đã xoá") : "Không rõ địa điểm", ...s, last: last.get(placeId) ?? null }))
    .sort((a, b) => (b.last?.getTime() ?? 0) - (a.last?.getTime() ?? 0));
  const total = places.reduce((s, p) => s + p.total, 0);
  const right = places.reduce((s, p) => s + p.right, 0);
  const submitted = submissions.filter((s) => s.submittedAt);
  const scored = submitted.filter((s) => s.postScore !== null);
  const avgScore = scored.length ? scored.reduce((s, x) => s + (x.postScore ?? 0), 0) / scored.length : null;

  const stats = [
    { label: "Câu thử thách", value: total.toLocaleString("vi-VN") },
    { label: "Câu đúng", value: right.toLocaleString("vi-VN") },
    { label: "Tỉ lệ đúng", value: total ? fmtPercent((right / total) * 100) : "—" },
    { label: "Lần dùng gợi ý", value: hints.toLocaleString("vi-VN") },
    { label: "Nhiệm vụ đã nộp", value: submitted.length.toLocaleString("vi-VN") },
    { label: "Điểm TB nhiệm vụ", value: fmtScore(avgScore) },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href="/quan-tri/ket-qua" className="text-sm font-bold text-brand-600 hover:underline">
        ← Danh sách học sinh
      </Link>

      <header className="glass flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-brand-800">{u.fullName}</h1>
          <p className="text-sm text-brand-900/70">
            {u.class ? `Lớp ${u.class.name}` : "Chưa có lớp"} · {u.nameOnly ? "Vào học bằng họ tên" : <span className="font-mono">{u.username}</span>}
            {!u.isActive && " · Đã khoá"} · Lần đầu vào {fmtDate(u.createdAt)} · Gần nhất {u.lastLoginAt ? fmtDate(u.lastLoginAt, true) : "chưa"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/export/ket-qua?hs=${u.id}`} className="btn btn-gold btn-sm">
            <Download className="h-4 w-4" /> Xuất Excel
          </a>
          <Link href={`/quan-tri/tai-khoan/${u.id}`} className="btn btn-ghost btn-sm !text-brand-700 !ring-brand-200">
            Tài khoản
          </Link>
        </div>
      </header>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <li key={s.label} className="glass p-4">
            <p className="text-xs font-semibold text-brand-900/65">{s.label}</p>
            <p className="text-xl font-extrabold text-brand-800">{s.value}</p>
          </li>
        ))}
      </ul>

      <section aria-labelledby="theo-dia-diem" className="space-y-3">
        <h2 id="theo-dia-diem" className="section-bar text-xl">
          Thử thách theo địa điểm
        </h2>
        {places.length === 0 ? (
          <p className="glass p-5 text-brand-900/75">Chưa làm Thử thách khám phá nào.</p>
        ) : (
          <div className="glass overflow-x-auto p-2">
            <table className="table min-w-[560px]">
              <thead>
                <tr>
                  <th scope="col">Địa điểm</th>
                  <th scope="col">Số câu</th>
                  <th scope="col">Đúng</th>
                  <th scope="col">Lần cuối</th>
                </tr>
              </thead>
              <tbody>
                {places.map((p) => (
                  <tr key={p.placeId ?? "?"}>
                    <td className="font-semibold text-brand-800">{p.name}</td>
                    <td>{p.total}</td>
                    <td>
                      {p.right} <span className={cn(pctChip((p.right / p.total) * 100), "ml-1")}>{fmtPercent((p.right / p.total) * 100)}</span>
                    </td>
                    <td className="text-brand-900/70">{p.last ? fmtDate(p.last, true) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="nhiem-vu" className="space-y-3">
        <h2 id="nhiem-vu" className="section-bar text-xl">
          Nhiệm vụ học tập
        </h2>
        {submissions.length === 0 ? (
          <p className="glass p-5 text-brand-900/75">Chưa làm nhiệm vụ nào thầy cô giao.</p>
        ) : (
          <div className="glass overflow-x-auto p-2">
            <table className="table min-w-[640px]">
              <thead>
                <tr>
                  <th scope="col">Nhiệm vụ</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Điểm trước</th>
                  <th scope="col">Điểm sau</th>
                  <th scope="col">Nộp lúc</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/giao-vien/cham-bai/${s.id}`} className="font-semibold text-brand-800 hover:underline">
                        {s.assignment.title}
                      </Link>
                    </td>
                    <td>{STATUS[s.status]}</td>
                    <td>{fmtScore(s.preScore)}</td>
                    <td className="font-semibold">{fmtScore(s.postScore)}</td>
                    <td className="text-brand-900/70">{s.submittedAt ? fmtDate(s.submittedAt, true) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {answers.length > 0 && (
        <section aria-labelledby="cac-cau" className="space-y-3">
          <h2 id="cac-cau" className="section-bar text-xl">
            Các câu đã trả lời {total > answers.length && <span className="text-base font-semibold text-brand-900/60">({answers.length} câu gần nhất)</span>}
          </h2>
          <ol className="glass divide-y divide-brand-100 p-2">
            {answers.map((a) => (
              <li key={a.id} className="flex gap-3 px-2 py-3 text-sm">
                {a.isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" aria-label="Đúng" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" aria-label="Sai" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-brand-950">{a.question.text}</p>
                  <p className="mt-0.5 text-brand-900/80">
                    Đã chọn: <span className={a.isCorrect ? "text-green-700" : "text-red-700"}>{choiceText(a.question.options, a.choiceIndex)}</span>
                    {!a.isCorrect && a.question.answerIndex !== null && (
                      <span className="text-brand-900/70"> · Đáp án: {choiceText(a.question.options, a.question.answerIndex)}</span>
                    )}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-brand-900/60">
                    <span>{fmtDate(a.createdAt, true)}</span>
                    {a.question.place && <span>· {a.question.place.name}</span>}
                    {a.usedHint && (
                      <span className="inline-flex items-center gap-0.5 text-[#6b4e00]">
                        · <Lightbulb className="h-3 w-3" /> có dùng gợi ý
                      </span>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="quan-ly" className="grid gap-5 md:grid-cols-2">
        <div className="glass space-y-3 p-5">
          <h2 id="quan-ly" className="text-lg font-extrabold text-brand-800">
            Sửa họ tên, lớp
          </h2>
          <ActionForm action={updateStudent.bind(null, u.id)} submitLabel="Lưu" className="space-y-3">
            <div>
              <label htmlFor="sua-ten" className="label">
                Họ và tên
              </label>
              <input id="sua-ten" name="fullName" defaultValue={u.fullName} required maxLength={60} className="input" />
            </div>
            <div>
              <label htmlFor="sua-lop" className="label">
                Lớp
              </label>
              <select id="sua-lop" name="classId" defaultValue={u.classId ?? ""} className="input">
                <option value="">Chưa có lớp</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </ActionForm>
        </div>
        <div className="glass space-y-3 p-5">
          <h2 className="text-lg font-extrabold text-brand-800">Xoá kết quả</h2>
          <p className="text-sm text-brand-900/75">Xoá kết quả thử thách để em làm lại từ đầu, hoặc xoá hẳn hồ sơ (ví dụ hồ sơ tạo do gõ sai tên).</p>
          <div className="flex flex-wrap gap-2">
            <form action={clearPractice.bind(null, u.id)}>
              <ConfirmButton
                message={`Xoá toàn bộ ${total} câu thử thách của ${u.fullName}? Không khôi phục được.`}
                className="btn btn-ghost btn-sm !text-red-700 !ring-red-200"
              >
                <Trash2 className="h-4 w-4" /> Xoá kết quả thử thách
              </ConfirmButton>
            </form>
            <form action={deleteStudent.bind(null, u.id)}>
              <ConfirmButton
                message={`Xoá hẳn học sinh ${u.fullName} cùng mọi kết quả (thử thách, nhiệm vụ, khảo sát)? Không khôi phục được.`}
                className="btn btn-danger btn-sm"
              >
                <Trash2 className="h-4 w-4" /> Xoá học sinh
              </ConfirmButton>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
