// Thông tin nhóm tác giả hiển thị ở trang Giới thiệu. Điền tên khi có (để trống thì chỉ hiện vai trò).
// Học sinh được thể hiện bằng hai nhân vật hoạt hình Huy và Lưu thay cho ảnh chụp.
export type Member = { name?: string; role: string; photo?: string; character?: "huy" | "luu"; note?: string };

export const TEAM: {
  teacher: Member;
  students: Member[];
  groupPhoto: string;
  classPhoto: string;
  /** Ảnh hoạt động của nhóm, hiện dưới phần nhóm tác giả */
  activities: { src: string; caption: string }[];
} = {
  teacher: { role: "Giáo viên hướng dẫn", photo: "/media/team/giao-vien.jpg" },
  students: [
    { name: "Huy", role: "Học sinh thực hiện", character: "huy" },
    { name: "Lưu", role: "Học sinh thực hiện", character: "luu" },
  ],
  groupPhoto: "/media/team/nhom-tac-gia.jpg",
  classPhoto: "/media/team/hoc-sinh-1.jpg",
  activities: [
    { src: "/media/team/hoat-dong-ke-chuyen.jpg", caption: "Lễ ra mắt câu lạc bộ “Kể chuyện di sản quê hương” tại Trường THCS Phổ Phong" },
    { src: "/media/team/hoat-dong-phong-may.jpg", caption: "Học sinh trải nghiệm EduHeritage AI 360° tại phòng máy" },
  ],
};
