"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertRole } from "@/lib/auth";
import { audit } from "@/lib/activity";
import { checkName, normalizeName } from "@/lib/name-entry";
import type { FormState } from "./auth";

// Quản trị: sửa, xoá kết quả của từng học sinh (trang "Kết quả học sinh")

const Id = z.string().min(1).max(40);

async function student(id: string) {
  Id.parse(id);
  const u = await db.user.findUnique({ where: { id }, select: { id: true, role: true, nameOnly: true, fullName: true } });
  if (!u || u.role !== "STUDENT") throw new Error("Không tìm thấy học sinh.");
  return u;
}

const refresh = (id?: string) => {
  revalidatePath("/quan-tri/ket-qua");
  if (id) revalidatePath(`/quan-tri/ket-qua/${id}`);
};

/** Sửa họ tên, lớp (khi em gõ sai tên hoặc chọn nhầm lớp) */
export async function updateStudent(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const me = await assertRole("ADMIN");
  const u = await student(id);
  const fullName = normalizeName(String(fd.get("fullName") ?? ""));
  const nameError = checkName(fullName);
  if (nameError) return { error: nameError.replace("Em nhập", "Nhập") };
  const classId = String(fd.get("classId") ?? "") || null;
  if (classId && !(await db.class.findUnique({ where: { id: classId }, select: { id: true } }))) return { error: "Lớp không tồn tại." };
  if (u.nameOnly) {
    // Hai hồ sơ cùng họ tên + lớp thì lần sau em gõ tên sẽ không biết vào hồ sơ nào
    const twin = await db.user.findFirst({
      where: { id: { not: id }, role: "STUDENT", nameOnly: true, classId, fullName: { equals: fullName, mode: "insensitive" } },
      select: { id: true },
    });
    if (twin) return { error: "Lớp này đã có một hồ sơ cùng họ tên. Hãy xoá bớt một hồ sơ trước." };
  }
  await db.user.update({ where: { id }, data: { fullName, classId } });
  await audit(me.id, "sua-hoc-sinh", id, { fullName, classId });
  refresh(id);
  return { ok: "Đã lưu." };
}

/** Xoá toàn bộ câu trả lời Thử thách khám phá của em (giữ nhiệm vụ, khảo sát) */
export async function clearPractice(id: string) {
  const me = await assertRole("ADMIN");
  await student(id);
  const { count } = await db.answer.deleteMany({ where: { studentId: id, phase: "PRACTICE" } });
  await audit(me.id, "xoa-ket-qua-thu-thach", id, { count });
  refresh(id);
}

/** Xoá hẳn học sinh cùng mọi kết quả */
export async function deleteStudent(id: string) {
  const me = await assertRole("ADMIN");
  const u = await student(id);
  await db.user.delete({ where: { id } });
  await audit(me.id, "xoa-hoc-sinh", id, { fullName: u.fullName });
  refresh();
  redirect("/quan-tri/ket-qua");
}
