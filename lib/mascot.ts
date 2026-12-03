/**
 * Lời giới thiệu của hai hướng dẫn viên nhí Huy và Lưu ở trang chủ: hai bạn thay phiên nhau nói theo thứ tự dưới đây.
 * Sửa xong chạy `npm run giong-doc` để tạo lại file đọc.
 */
export type Guide = "huy" | "luu";

export const GUIDE_NAMES: Record<Guide, string> = { huy: "Huy", luu: "Lưu" };

export const MASCOT_LINES: { who: Guide; text: string }[] = [
  { who: "huy", text: "Xin chào các bạn! Mình là Huy, còn đây là bạn Lưu. Chúng mình là hướng dẫn viên nhí của EduHeritage AI 360°." },
  {
    who: "luu",
    text: "Cùng chúng mình tham quan Bảo tàng Tổng hợp tỉnh Quảng Ngãi, Khu lưu niệm Thủ tướng Phạm Văn Đồng, văn hoá Sa Huỳnh và nhiều di tích khác qua ảnh 360° nhé!",
  },
  {
    who: "huy",
    text: "Hãy bấm vào các điểm sáng màu vàng để xem hiện vật và nghe thuyết minh, rồi vượt qua Thử thách khám phá để nhận điểm.",
  },
  { who: "luu", text: "Có thắc mắc gì, bạn cứ hỏi Trợ lý AI ở góc phải màn hình. Chúc các bạn học thật vui!" },
];
