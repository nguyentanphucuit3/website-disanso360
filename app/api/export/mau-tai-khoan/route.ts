import ExcelJS from "exceljs";
import { getCurrentUser } from "@/lib/auth";

// Tệp mẫu để nhập tài khoản hàng loạt

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new Response("Không có quyền", { status: 403 });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Tài khoản", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Họ và tên", key: "name", width: 28 },
    { header: "Tên đăng nhập", key: "username", width: 18 },
    { header: "Mật khẩu", key: "password", width: 14 },
    { header: "Vai trò", key: "role", width: 12 },
    { header: "Lớp", key: "cls", width: 8 },
  ];
  ws.addRows([
    { name: "Nguyễn Văn An", username: "", password: "", role: "Học sinh", cls: "8A" },
    { name: "Trần Thị Bình", username: "binh.tran", password: "", role: "Học sinh", cls: "8A" },
    { name: "Lê Minh Châu", username: "", password: "", role: "Giáo viên", cls: "8A" },
  ]);
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D5FD1" } };

  const help = wb.addWorksheet("Hướng dẫn");
  help.getColumn(1).width = 110;
  [
    "HƯỚNG DẪN NHẬP TÀI KHOẢN",
    "• Mỗi dòng ở trang \"Tài khoản\" là một người. Chỉ cột \"Họ và tên\" là bắt buộc. Xoá 3 dòng ví dụ trước khi nhập.",
    "• Tên đăng nhập: chữ không dấu, số, dấu chấm hoặc gạch (3–32 kí tự). Để trống thì hệ thống tự tạo, ví dụ Nguyễn Văn An → annv.",
    "• Mật khẩu: ít nhất 6 kí tự. Để trống thì hệ thống tự tạo ngẫu nhiên và hiện ra sau khi nhập để tải về.",
    "• Vai trò: Học sinh / Giáo viên / Quản trị. Để trống được hiểu là Học sinh.",
    "• Lớp: ví dụ 6A, 7B, 8A… Lớp chưa có sẽ được tạo trong năm học hiện tại. Với giáo viên, đây là lớp được phân công.",
    "• Tên đăng nhập đã tồn tại sẽ được bỏ qua (không ghi đè tài khoản cũ).",
  ].forEach((t, i) => {
    const r = help.addRow([t]);
    if (i === 0) r.font = { bold: true, size: 14 };
  });

  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="mau-nhap-tai-khoan.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
