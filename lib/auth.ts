import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { ROLE_HOME } from "./constants";

export const SESSION_COOKIE = "ds360_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 ngày
/** Học sinh vào bằng họ tên: phiên ngắn để máy dùng chung ở phòng máy không giữ tên bạn trước quá lâu */
export const NAME_ONLY_MAX_AGE = 60 * 60 * 4; // 4 giờ

export type Session = { userId: string; role: Role; fullName: string };

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("Thiếu SESSION_SECRET trong .env");
  return new TextEncoder().encode(s);
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}

export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSession(s: Session, maxAge = MAX_AGE) {
  const token = await new SignJWT({ role: s.role, name: s.fullName })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(s.userId)
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(secret());
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function readToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    return { userId: payload.sub, role: payload.role as Role, fullName: String(payload.name ?? "") };
  } catch {
    return null;
  }
}

/** Phiên đăng nhập từ cookie (chưa kiểm tra CSDL) */
export async function getSession() {
  const jar = await cookies();
  return readToken(jar.get(SESSION_COOKIE)?.value);
}

/** Người dùng hiện tại, kiểm tra tài khoản còn hoạt động */
export async function getCurrentUser() {
  const s = await getSession();
  if (!s) return null;
  const user = await db.user.findUnique({
    where: { id: s.userId },
    select: { id: true, fullName: true, username: true, role: true, isActive: true, nameOnly: true, classId: true, schoolId: true },
  });
  if (!user || !user.isActive) return null;
  return user;
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** Bắt buộc đăng nhập với một trong các vai trò; quản trị luôn được phép */
export async function requireRole(...roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  if (user.role !== "ADMIN" && roles.length && !roles.includes(user.role)) redirect(ROLE_HOME[user.role]);
  return user;
}

/** Dùng trong server action / route handler: ném lỗi thay vì chuyển trang */
export async function assertRole(...roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Bạn cần đăng nhập.");
  if (user.role !== "ADMIN" && roles.length && !roles.includes(user.role)) throw new Error("Bạn không có quyền.");
  return user;
}

/** Giáo viên chỉ được truy cập lớp mình phụ trách; quản trị truy cập tất cả */
export async function canAccessClass(user: CurrentUser, classId: string) {
  if (user.role === "ADMIN") return true;
  if (user.role !== "TEACHER") return false;
  const link = await db.classTeacher.findUnique({
    where: { classId_teacherId: { classId, teacherId: user.id } },
  });
  return !!link;
}

export async function teacherClassIds(user: CurrentUser) {
  if (user.role === "ADMIN") return (await db.class.findMany({ select: { id: true } })).map((c) => c.id);
  const links = await db.classTeacher.findMany({ where: { teacherId: user.id }, select: { classId: true } });
  return links.map((l) => l.classId);
}
