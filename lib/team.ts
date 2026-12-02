// Thông tin nhóm tác giả hiển thị ở trang Giới thiệu. Điền tên khi có (để trống thì chỉ hiện vai trò).
export type Member = { name?: string; role: string; photo: string; note?: string };

export const TEAM: {
  teacher: Member;
  students: Member[];
  groupPhoto: string;
  classPhoto: string;
} = {
  teacher: { role: "Giáo viên hướng dẫn", photo: "/media/team/giao-vien.jpg" },
  students: [
    { role: "Học sinh thực hiện", photo: "/media/team/hoc-sinh-3.jpg" },
    { role: "Học sinh thực hiện", photo: "/media/team/hoc-sinh-4.jpg" },
  ],
  groupPhoto: "/media/team/nhom-tac-gia.jpg",
  classPhoto: "/media/team/hoc-sinh-1.jpg",
};
