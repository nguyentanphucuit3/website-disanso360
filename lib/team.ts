// Thông tin nhóm tác giả hiển thị ở trang Giới thiệu. Điền tên khi có (để trống thì chỉ hiện vai trò).
// Học sinh được thể hiện bằng hai nhân vật hoạt hình Huy và Na thay cho ảnh chụp.
export type Member = { name?: string; role: string; photo?: string; character?: "huy" | "na"; note?: string };

export const TEAM: {
  teacher: Member;
  students: Member[];
  groupPhoto: string;
  classPhoto: string;
} = {
  teacher: { role: "Giáo viên hướng dẫn", photo: "/media/team/giao-vien.jpg" },
  students: [
    { name: "Huy", role: "Học sinh thực hiện", character: "huy" },
    { name: "Na", role: "Học sinh thực hiện", character: "na" },
  ],
  groupPhoto: "/media/team/nhom-tac-gia.jpg",
  classPhoto: "/media/team/hoc-sinh-1.jpg",
};
