export const SITE = {
  name: "Di sản số 360°",
  brand: "DI SẢN SỐ 360°",
  slogan: "Khám phá di sản – Kết nối tri thức – Học tập cùng AI",
  description:
    "Bảo tàng thực tế ảo 360° tích hợp AI giúp học sinh THCS Quảng Ngãi học Lịch sử, Địa lí và Giáo dục địa phương qua di sản quê hương.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://disanso360.io.vn").replace(/\/$/, ""),
  locale: "vi_VN",
};

export const ROLE_LABEL = { STUDENT: "Học sinh", TEACHER: "Giáo viên", ADMIN: "Quản trị" } as const;

export const ROLE_HOME = { STUDENT: "/hoc-tap", TEACHER: "/giao-vien", ADMIN: "/quan-tri" } as const;

export const SUBJECTS: Record<string, string> = {
  "lich-su": "Lịch sử",
  "dia-ly": "Địa lí",
  gddp: "Giáo dục địa phương",
};

export const PLACE_KINDS: Record<string, string> = {
  "bao-tang": "Bảo tàng",
  "di-tich-lich-su": "Di tích lịch sử",
  "di-tich-khao-co": "Di tích khảo cổ",
  "danh-thang": "Danh lam thắng cảnh",
  "lang-nghe": "Làng nghề",
  "le-hoi": "Lễ hội",
  "cong-trinh": "Công trình",
  khac: "Khác",
};

export const LEVEL_LABEL = {
  NHAN_BIET: "Nhận biết",
  THONG_HIEU: "Thông hiểu",
  VAN_DUNG: "Vận dụng",
} as const;

export const SURVEY_QUESTIONS = [
  "Em cảm thấy hứng thú khi học bằng website.",
  "Hình ảnh 360° giúp em hiểu rõ hơn về di sản.",
  "Trợ lý AI giúp em giải đáp thắc mắc.",
  "Em dễ dàng sử dụng các chức năng của website.",
  "Em mong muốn tiếp tục học bằng website này.",
];

export const FEEDBACK_CATEGORIES: Record<string, string> = {
  loi: "Báo lỗi",
  "gop-y": "Góp ý",
  khac: "Khác",
};

/** Tên tiếng Việt của các thao tác trong nhật kí quản trị */
export const AUDIT_LABEL: Record<string, string> = {
  "dang-nhap": "Đăng nhập",
  "doi-mat-khau": "Đổi mật khẩu",
  "tao-tai-khoan": "Tạo tài khoản",
  "sua-tai-khoan": "Sửa tài khoản",
  "nhap-tai-khoan": "Nhập tài khoản từ Excel",
  "dat-lai-mat-khau": "Đặt lại mật khẩu",
  "khoa-tai-khoan": "Khoá tài khoản",
  "mo-tai-khoan": "Mở khoá tài khoản",
  "sua-truong": "Sửa thông tin trường",
  "tao-lop": "Tạo lớp",
  "xoa-lop": "Xoá lớp",
  "phan-cong-gv": "Phân công giáo viên",
  "tao-dia-diem": "Tạo địa điểm",
  "sua-dia-diem": "Sửa địa điểm",
  "xoa-dia-diem": "Xoá địa điểm",
  "them-canh-360": "Thêm cảnh 360°",
  "sua-canh-360": "Sửa cảnh 360°",
  "xoa-canh-360": "Xoá cảnh 360°",
  "them-diem-tuong-tac": "Thêm điểm tương tác",
  "sua-diem-tuong-tac": "Sửa điểm tương tác",
  "xoa-diem-tuong-tac": "Xoá điểm tương tác",
  "them-anh": "Thêm ảnh tư liệu",
  "xoa-anh": "Xoá ảnh tư liệu",
  "luu-tri-thuc": "Lưu tri thức AI",
  "xoa-tri-thuc": "Xoá tri thức AI",
  "tao-cau-hoi": "Tạo câu hỏi",
  "sua-cau-hoi": "Sửa câu hỏi",
  "an-cau-hoi": "Ẩn câu hỏi",
  "hien-cau-hoi": "Hiện câu hỏi",
  "tao-nhiem-vu": "Giao nhiệm vụ",
  "sua-nhiem-vu": "Sửa nhiệm vụ",
  "xoa-nhiem-vu": "Xoá nhiệm vụ",
  "dong-nhiem-vu": "Đóng nhiệm vụ",
  "mo-nhiem-vu": "Mở lại nhiệm vụ",
  "cho-lam-lai": "Cho làm lại bài",
  "cham-bai": "Chấm bài",
  "nop-bai-truoc": "Nộp bài kiểm tra đầu vào",
  "nop-bai-sau": "Nộp bài kiểm tra sau",
  "xuat-excel": "Xuất Excel thống kê",
  "sao-luu-du-lieu": "Tải bản sao lưu",
};
