import ExcelJS from "exceljs";
import { getCurrentUser } from "@/lib/auth";
import { choiceText, loadAnswers, loadSummaries, parseFilter } from "@/lib/student-results";
import { fmtDate, slugify, vnDateStamp } from "@/lib/utils";

// Kết quả học sinh ra Excel: trang "Tổng hợp" (mỗi em một dòng) và "Chi tiết thử thách" (mỗi câu một dòng).
// ?hs=<id> chỉ xuất một em; còn lại lọc giống trang Quản trị → Kết quả học sinh (q, lop, loc).

const fmt = (d: Date | null) => (d ? fmtDate(d, true) : "");

function styleHead(ws: ExcelJS.Worksheet) {
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1256B0" } };
  head.alignment = { vertical: "middle", wrapText: true };
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new Response("Không có quyền", { status: 403 });

  const url = new URL(req.url);
  const one = url.searchParams.get("hs")?.slice(0, 40) || undefined;
  const { rows } = await loadSummaries(parseFilter(Object.fromEntries(url.searchParams)), { id: one });
  if (one && !rows.length) return new Response("Không tìm thấy học sinh", { status: 404 });

  const wb = new ExcelJS.Workbook();
  const sum = wb.addWorksheet("Tổng hợp", { views: [{ state: "frozen", ySplit: 1 }] });
  sum.columns = [
    { header: "STT", key: "stt", width: 6 },
    { header: "Họ và tên", key: "name", width: 26 },
    { header: "Lớp", key: "cls", width: 8 },
    { header: "Cách vào", key: "how", width: 12 },
    { header: "Câu thử thách", key: "total", width: 12 },
    { header: "Câu đúng", key: "right", width: 10 },
    { header: "Tỉ lệ đúng", key: "pct", width: 11, style: { numFmt: "0%" } },
    { header: "Nhiệm vụ đã nộp", key: "subs", width: 14 },
    { header: "Điểm TB nhiệm vụ", key: "avg", width: 14, style: { numFmt: "0.0" } },
    { header: "Hoạt động gần nhất", key: "last", width: 18 },
  ];
  rows.forEach((r, i) =>
    sum.addRow({
      stt: i + 1,
      name: r.fullName,
      cls: r.className ?? "",
      how: r.nameOnly ? "Nhập họ tên" : "Tài khoản",
      total: r.practiceTotal,
      right: r.practiceRight,
      pct: r.practiceTotal ? r.practiceRight / r.practiceTotal : null,
      subs: r.submitted,
      avg: r.avgScore,
      last: fmt(r.lastActive),
    }),
  );
  styleHead(sum);

  const byId = new Map(rows.map((r) => [r.id, r]));
  const answers = rows.length ? await loadAnswers([...byId.keys()], 50000) : [];
  const det = wb.addWorksheet("Chi tiết thử thách", { views: [{ state: "frozen", ySplit: 1 }] });
  det.columns = [
    { header: "Họ và tên", key: "name", width: 24 },
    { header: "Lớp", key: "cls", width: 8 },
    { header: "Thời gian", key: "at", width: 17 },
    { header: "Địa điểm", key: "place", width: 30 },
    { header: "Câu hỏi", key: "q", width: 60 },
    { header: "Đã chọn", key: "chosen", width: 36 },
    { header: "Đáp án đúng", key: "ans", width: 36 },
    { header: "Kết quả", key: "ok", width: 9 },
    { header: "Dùng gợi ý", key: "hint", width: 10 },
  ];
  for (const a of answers) {
    const r = byId.get(a.studentId);
    det.addRow({
      name: r?.fullName ?? "",
      cls: r?.className ?? "",
      at: fmt(a.createdAt),
      place: a.question.place?.name ?? "",
      q: a.question.text,
      chosen: choiceText(a.question.options, a.choiceIndex),
      ans: choiceText(a.question.options, a.question.answerIndex),
      ok: a.isCorrect ? "Đúng" : "Sai",
      hint: a.usedHint ? "Có" : "",
    });
  }
  styleHead(det);
  det.getColumn("q").alignment = { wrapText: true, vertical: "top" };

  const name = one && rows[0] ? `ket-qua-${slugify(rows[0].fullName)}` : "ket-qua-hoc-sinh";
  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}-${vnDateStamp()}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
