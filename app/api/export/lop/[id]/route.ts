import ExcelJS from "exceljs";
import { canAccessClass, getCurrentUser } from "@/lib/auth";
import { classReport } from "@/lib/teacher";
import { SURVEY_QUESTIONS } from "@/lib/constants";
import { fmtDate, slugify, vnDateStamp } from "@/lib/utils";
import { audit } from "@/lib/activity";

// Xuất số liệu một lớp ra Excel: học sinh, nhiệm vụ, mức độ câu hỏi, khảo sát

const round = (v: number | null | undefined, d = 1) => (v === null || v === undefined ? null : Math.round(v * 10 ** d) / 10 ** d);

function sheet(wb: ExcelJS.Workbook, name: string, columns: { header: string; key: string; width: number }[], rows: Record<string, unknown>[]) {
  const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = columns;
  ws.addRows(rows);
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D5FD1" } };
  head.alignment = { vertical: "middle", wrapText: true };
  head.height = 30;
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return ws;
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const { id } = await params;
  if (!user || !(await canAccessClass(user, id))) return new Response("Không có quyền", { status: 403 });
  const r = await classReport(id);
  if (!r) return new Response("Không tìm thấy lớp", { status: 404 });

  const wb = new ExcelJS.Workbook();
  wb.creator = "EduHeritage AI 360°";
  wb.created = new Date();

  sheet(
    wb,
    "Học sinh",
    [
      { header: "STT", key: "stt", width: 6 },
      { header: "Họ và tên", key: "name", width: 28 },
      { header: "Tên đăng nhập", key: "username", width: 16 },
      { header: "Mức năng lực", key: "tier", width: 14 },
      { header: "% đúng (10 câu gần nhất)", key: "recent", width: 14 },
      { header: "Thử thách đúng", key: "pRight", width: 12 },
      { header: "Thử thách đã làm", key: "pTotal", width: 12 },
      { header: "Bài đã nộp", key: "submitted", width: 10 },
      { header: "TB điểm trước", key: "pre", width: 12 },
      { header: "TB điểm sau", key: "post", width: 12 },
      { header: "Tiến bộ TB", key: "gain", width: 11 },
      { header: "Địa điểm đã xem", key: "places", width: 12 },
      { header: "Thời gian học (phút)", key: "minutes", width: 14 },
      { header: "Số lần hỏi AI", key: "ai", width: 11 },
      { header: "Số lần xin gợi ý", key: "hints", width: 11 },
      { header: "Hiện vật đã mở", key: "hotspots", width: 11 },
      { header: "Đăng nhập gần nhất", key: "login", width: 18 },
    ],
    r.rows
      .filter((s) => s.isActive)
      .map((s, i) => ({
        stt: i + 1,
        name: s.fullName,
        username: s.username,
        tier: s.tier,
        recent: round(s.recentPct, 0),
        pRight: s.practiceRight,
        pTotal: s.practiceTotal,
        submitted: s.submitted,
        pre: round(s.avgPre),
        post: round(s.avgPost),
        gain: round(s.gain),
        places: s.places,
        minutes: Math.round(s.timeSec / 60),
        ai: s.aiAsks,
        hints: s.hints,
        hotspots: s.hotspots,
        login: s.lastLoginAt ? fmtDate(s.lastLoginAt, true) : "Chưa đăng nhập",
      })),
  );

  sheet(
    wb,
    "Nhiệm vụ",
    [
      { header: "Nhiệm vụ", key: "title", width: 40 },
      { header: "Hạn nộp", key: "due", width: 18 },
      { header: "Trạng thái", key: "open", width: 10 },
      { header: "Đã bắt đầu", key: "started", width: 10 },
      { header: "Đã nộp", key: "submitted", width: 9 },
      { header: "Đã chấm", key: "graded", width: 9 },
      { header: "TB trước", key: "pre", width: 10 },
      { header: "TB sau", key: "post", width: 10 },
      { header: "Tiến bộ TB", key: "gain", width: 10 },
      { header: "% đạt ≥ 5", key: "pass", width: 10 },
    ],
    r.perAssignment.map((a) => ({
      title: a.title,
      due: a.dueAt ? fmtDate(a.dueAt, true) : "",
      open: a.isOpen ? "Đang mở" : "Đã đóng",
      started: a.started,
      submitted: a.submitted,
      graded: a.graded,
      pre: round(a.avgPre),
      post: round(a.avgPost),
      gain: round(a.gain),
      pass: round(a.passRate, 0),
    })),
  );

  sheet(
    wb,
    "Mức độ câu hỏi",
    [
      { header: "Mức độ", key: "label", width: 14 },
      { header: "Số lượt trả lời", key: "total", width: 14 },
      { header: "Số lượt đúng", key: "right", width: 12 },
      { header: "% đúng", key: "pct", width: 10 },
    ],
    r.byLevel.map((l) => ({ label: l.label, total: l.total, right: l.right, pct: round(l.percent, 0) })),
  );

  const sv = sheet(
    wb,
    "Khảo sát",
    [
      { header: "Học sinh", key: "who", width: 26 },
      ...SURVEY_QUESTIONS.map((q, i) => ({ header: `C${i + 1}. ${q}`, key: `q${i + 1}`, width: 18 })),
      { header: "Góp ý", key: "comment", width: 50 },
      { header: "Thời gian", key: "at", width: 18 },
    ],
    r.survey.rows.map((x) => ({ who: x.user.fullName, q1: x.q1, q2: x.q2, q3: x.q3, q4: x.q4, q5: x.q5, comment: x.comment ?? "", at: fmtDate(x.createdAt, true) })),
  );
  const mean = sv.addRow({ who: "Điểm trung bình", ...Object.fromEntries(r.survey.means.map((m, i) => [`q${i + 1}`, round(m, 2)])) });
  mean.font = { bold: true };

  const buf = await wb.xlsx.writeBuffer();
  await audit(user.id, "xuat-excel", id);
  const name = `thong-ke-lop-${slugify(r.cls.name)}-${vnDateStamp()}.xlsx`;
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
