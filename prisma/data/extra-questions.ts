// Câu hỏi bổ sung cho các địa điểm có ảnh 360° nhưng ít nội dung trong Tài liệu GDĐP.
// Giáo viên nên rà soát lại trước khi dùng cho bài kiểm tra chính thức.
import type { Level } from "@prisma/client";

type Extra = {
  place: string;
  text: string;
  options: string[];
  answer: number;
  explanation: string;
  level: Level;
  grade: number;
  subject: string;
  source: string;
};

const PVD = "Tư liệu Khu lưu niệm Thủ tướng Phạm Văn Đồng";

export const EXTRA_QUESTIONS: Extra[] = [
  // Khu lưu niệm Thủ tướng Phạm Văn Đồng
  {
    place: "khu-luu-niem-pham-van-dong",
    text: "Khu lưu niệm Thủ tướng Phạm Văn Đồng nằm ở huyện nào của tỉnh Quảng Ngãi (trước khi sắp xếp đơn vị hành chính)?",
    options: ["Đức Phổ", "Mộ Đức", "Sơn Tịnh", "Bình Sơn"],
    answer: 1,
    explanation: "Khu lưu niệm Thủ tướng Phạm Văn Đồng nằm ở huyện Mộ Đức, quê hương của Thủ tướng.",
    level: "NHAN_BIET",
    grade: 9,
    subject: "lich-su",
    source: "Tài liệu GDĐP lớp 9, tr. 17",
  },
  {
    place: "khu-luu-niem-pham-van-dong",
    text: "Thủ tướng Phạm Văn Đồng sinh năm nào?",
    options: ["1890", "1906", "1911", "1930"],
    answer: 1,
    explanation: "Phạm Văn Đồng sinh năm 1906 và mất năm 2000.",
    level: "NHAN_BIET",
    grade: 9,
    subject: "lich-su",
    source: PVD,
  },
  {
    place: "khu-luu-niem-pham-van-dong",
    text: "Phạm Văn Đồng đứng đầu Chính phủ nước ta trong khoảng thời gian nào?",
    options: ["1945 – 1955", "1955 – 1987", "1976 – 1991", "1987 – 2000"],
    answer: 1,
    explanation: "Phạm Văn Đồng là Thủ tướng (từ 1981 là Chủ tịch Hội đồng Bộ trưởng) trong hơn 30 năm, từ 1955 đến 1987.",
    level: "THONG_HIEU",
    grade: 9,
    subject: "lich-su",
    source: PVD,
  },
  {
    place: "khu-luu-niem-pham-van-dong",
    text: "Phạm Văn Đồng là học trò xuất sắc và người cộng sự gần gũi của ai?",
    options: ["Phan Bội Châu", "Huỳnh Thúc Kháng", "Chủ tịch Hồ Chí Minh", "Lê Duẩn"],
    answer: 2,
    explanation: "Phạm Văn Đồng là học trò xuất sắc, người cộng sự gần gũi của Chủ tịch Hồ Chí Minh.",
    level: "NHAN_BIET",
    grade: 9,
    subject: "lich-su",
    source: PVD,
  },
  {
    place: "khu-luu-niem-pham-van-dong",
    text: "Theo Tài liệu GDĐP lớp 9, Khu lưu niệm Thủ tướng Phạm Văn Đồng thuộc nhóm di tích nào?",
    options: ["Di tích khảo cổ", "Công trình lưu niệm danh nhân", "Danh lam thắng cảnh", "Di tích tội ác chiến tranh"],
    answer: 1,
    explanation: "Đây là công trình lưu niệm danh nhân đã được công nhận là di tích lịch sử.",
    level: "THONG_HIEU",
    grade: 9,
    subject: "lich-su",
    source: "Tài liệu GDĐP lớp 9, tr. 16",
  },
  {
    place: "khu-luu-niem-pham-van-dong",
    text: "Việc tham quan Khu lưu niệm Thủ tướng Phạm Văn Đồng có ý nghĩa gì nhất đối với học sinh?",
    options: [
      "Chủ yếu để vui chơi, chụp ảnh",
      "Giáo dục truyền thống, học tập tấm gương đạo đức, lối sống giản dị của Thủ tướng",
      "Để mua đặc sản địa phương",
      "Để tìm hiểu về văn hoá Sa Huỳnh",
    ],
    answer: 1,
    explanation: "Khu lưu niệm là địa chỉ giáo dục truyền thống, giúp học sinh học tập tấm gương của Thủ tướng Phạm Văn Đồng.",
    level: "VAN_DUNG",
    grade: 9,
    subject: "gddp",
    source: PVD,
  },
  // Nguyễn Nghiêm – phong trào 1930 ở Đức Phổ
  {
    place: "nguyen-nghiem",
    text: "Tháng 3/1930, Đảng bộ tỉnh Quảng Ngãi được thành lập do đồng chí nào làm Bí thư?",
    options: ["Phạm Văn Đồng", "Nguyễn Nghiêm", "Trần Kiên", "Huỳnh Thúc Kháng"],
    answer: 1,
    explanation: "Đảng bộ tỉnh Quảng Ngãi được thành lập tháng 3/1930 do đồng chí Nguyễn Nghiêm làm Bí thư.",
    level: "NHAN_BIET",
    grade: 9,
    subject: "lich-su",
    source: "Tài liệu GDĐP lớp 9, tr. 8",
  },
  {
    place: "nguyen-nghiem",
    text: "Cuộc biểu tình chiếm Huyện đường Đức Phổ do đồng chí Nguyễn Nghiêm lãnh đạo diễn ra vào ngày nào?",
    options: ["3/2/1930", "8/10/1930", "11/3/1945", "28/8/1959"],
    answer: 1,
    explanation: "Ngày 8/10/1930, hơn 3 000 đồng bào Đức Phổ biểu tình chiếm Huyện đường.",
    level: "NHAN_BIET",
    grade: 9,
    subject: "lich-su",
    source: "Tài liệu GDĐP lớp 9, tr. 8",
  },
  {
    place: "nguyen-nghiem",
    text: "Khoảng bao nhiêu đồng bào huyện Đức Phổ đã tham gia cuộc biểu tình chiếm Huyện đường ngày 8/10/1930?",
    options: ["Hơn 300 người", "Hơn 1 000 người", "Hơn 3 000 người", "Hơn 10 000 người"],
    answer: 2,
    explanation: "Tài liệu ghi nhận hơn 3 000 đồng bào huyện Đức Phổ tham gia.",
    level: "NHAN_BIET",
    grade: 9,
    subject: "lich-su",
    source: "Tài liệu GDĐP lớp 9, tr. 8",
  },
  {
    place: "nguyen-nghiem",
    text: "Cuộc biểu tình chiếm Huyện đường Đức Phổ (8/10/1930) là đỉnh cao của phong trào nào ở Quảng Ngãi?",
    options: ["Phong trào Cần vương", "Phong trào “chia lửa với Xô viết Nghệ – Tĩnh”", "Phong trào Đồng khởi", "Phong trào dân chủ 1936 – 1939"],
    answer: 1,
    explanation: "Đây là đỉnh cao của phong trào “chia lửa với Xô viết Nghệ – Tĩnh” ở Quảng Ngãi.",
    level: "THONG_HIEU",
    grade: 9,
    subject: "lich-su",
    source: "Tài liệu GDĐP lớp 9, tr. 8",
  },
  {
    place: "nguyen-nghiem",
    text: "Đêm 7 rạng sáng 8/10/1930, nhân dân các xã Phổ Phong, Phổ Nhơn, Phổ Văn, Phổ Thuận… tập trung về đâu để dự mít tinh?",
    options: ["Gò Cây Thị", "Núi Thiên Ấn", "Thành cổ Châu Sa", "Bến Tam Thương"],
    answer: 0,
    explanation: "Nhân dân tập trung về gò Cây Thị để dự mít tinh trước khi kéo lên chiếm Huyện đường.",
    level: "NHAN_BIET",
    grade: 9,
    subject: "lich-su",
    source: "Tài liệu GDĐP lớp 9, tr. 19",
  },
  {
    place: "nguyen-nghiem",
    text: "Vì sao năm 1930 Tỉnh uỷ chọn Đức Phổ làm huyện điểm mở đầu đợt đấu tranh trong toàn tỉnh?",
    options: [
      "Vì Đức Phổ có nhiều đồn điền của Pháp",
      "Vì lúc đó cơ quan Tỉnh uỷ đóng trên địa bàn huyện",
      "Vì Đức Phổ là huyện miền núi",
      "Vì Đức Phổ giáp với tỉnh Bình Định",
    ],
    answer: 1,
    explanation: "Do cơ quan Tỉnh uỷ đóng trên địa bàn nên Tỉnh uỷ chọn Đức Phổ làm huyện điểm.",
    level: "THONG_HIEU",
    grade: 9,
    subject: "lich-su",
    source: "Tài liệu GDĐP lớp 9, tr. 19",
  },
  // Bảo tàng – văn hoá Sa Huỳnh
  {
    place: "bao-tang-tong-hop-quang-ngai",
    text: "Khi tham quan phòng trưng bày văn hoá Sa Huỳnh, em sẽ thấy loại hiện vật tiêu biểu nhất nào?",
    options: ["Trống đồng", "Mộ chum bằng gốm", "Tượng đá Chăm", "Súng thần công"],
    answer: 1,
    explanation: "Đặc trưng của văn hoá Sa Huỳnh là chôn người chết trong chum, vò bằng gốm (mộ chum).",
    level: "NHAN_BIET",
    grade: 6,
    subject: "lich-su",
    source: "Tài liệu GDĐP lớp 6, tr. 10",
  },
];
