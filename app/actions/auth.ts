"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/constants";
import { audit } from "@/lib/activity";
import { STATIC_NOTICE, staticMode } from "@/lib/static-data";
import { signInByName } from "@/lib/name-entry";

export type FormState = { error?: string; ok?: string } | undefined;

const LoginSchema = z.object({
  username: z.string().trim().min(1, "Nhập tên đăng nhập"),
  password: z.string().min(1, "Nhập mật khẩu"),
  next: z.string().optional(),
});

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  if (staticMode()) return { error: STATIC_NOTICE };
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { username, password, next } = parsed.data;
  const user = await db.user.findUnique({ where: { username: username.toLowerCase() } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Tên đăng nhập hoặc mật khẩu không đúng." };
  }
  if (!user.isActive) return { error: "Tài khoản đã bị khoá. Liên hệ quản trị viên." };
  if (user.nameOnly) return { error: "Hồ sơ này vào bằng họ tên: em chọn mục “Nhập họ tên” nhé." };
  await createSession({ userId: user.id, role: user.role, fullName: user.fullName });
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit(user.id, "dang-nhap");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  redirect(safeNext ?? ROLE_HOME[user.role]);
}

export async function logout() {
  await destroySession();
  redirect("/");
}

// ───────── Học sinh vào học bằng họ tên + lớp ─────────

const NameInput = z.object({ fullName: z.string().max(200), classId: z.string().max(40).nullable() });

/** Từ trang Đăng nhập: vào xong chuyển tới khu học tập (hoặc trang đang dở) */
export async function enterByName(_: FormState, formData: FormData): Promise<FormState> {
  if (staticMode()) return { error: STATIC_NOTICE };
  const parsed = NameInput.safeParse({ fullName: formData.get("fullName") ?? "", classId: formData.get("classId") || null });
  if (!parsed.success) return { error: "Thông tin chưa hợp lệ." };
  const r = await signInByName(parsed.data.fullName, parsed.data.classId);
  if ("error" in r) return { error: r.error };
  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : ROLE_HOME.STUDENT);
}

/** Từ ô Thử thách khám phá: vào xong làm tiếp ngay tại chỗ */
export async function enterByNameInline(fullName: string, classId: string | null): Promise<{ error?: string }> {
  if (staticMode()) return { error: STATIC_NOTICE };
  const parsed = NameInput.safeParse({ fullName, classId: classId || null });
  if (!parsed.success) return { error: "Thông tin chưa hợp lệ." };
  const r = await signInByName(parsed.data.fullName, parsed.data.classId);
  return "error" in r ? { error: r.error } : {};
}

/** "Không phải em?": thoát hồ sơ hiện tại mà không rời trang */
export async function leaveName() {
  await destroySession();
}

const PwSchema = z
  .object({
    current: z.string().min(1, "Nhập mật khẩu hiện tại"),
    password: z.string().min(6, "Mật khẩu mới tối thiểu 6 kí tự"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Mật khẩu nhập lại không khớp", path: ["confirm"] });

export async function changePassword(_: FormState, formData: FormData): Promise<FormState> {
  const me = await getCurrentUser();
  if (!me) return { error: "Bạn cần đăng nhập." };
  const parsed = PwSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verifyPassword(parsed.data.current, user.passwordHash))) return { error: "Mật khẩu hiện tại không đúng." };
  await db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(parsed.data.password) } });
  await audit(me.id, "doi-mat-khau");
  return { ok: "Đã đổi mật khẩu." };
}
