import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "./db";
import { createSession, hashPassword, NAME_ONLY_MAX_AGE } from "./auth";
import { audit } from "./activity";
import { slugify } from "./utils";
import type { ClassOption } from "@/components/site/NameEntryForm";

export type { ClassOption };

// Học sinh vào học bằng họ tên + lớp, không cần mật khẩu.
// Cùng họ tên (không phân biệt hoa thường) và cùng lớp → dùng lại hồ sơ cũ, nên kết quả các lần làm được gộp về một em.
// Chỉ khớp với hồ sơ tạo theo cách này: không ai gõ tên mà vào được tài khoản có mật khẩu.

/** "  nguyễn   văn AN " → "Nguyễn Văn An" */
export function normalizeName(raw: string) {
  return raw
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((w) => w.charAt(0).toLocaleUpperCase("vi") + w.slice(1).toLocaleLowerCase("vi"))
    .join(" ");
}

const NAME_RE = /^\p{L}+(?: \p{L}+)+$/u;

export function checkName(name: string): string | null {
  if (!name) return "Em nhập họ và tên nhé.";
  if (name.length > 60) return "Họ tên dài quá, em kiểm tra lại nhé.";
  if (!NAME_RE.test(name)) return "Em nhập đủ họ và tên, chỉ gồm chữ cái (ví dụ: Nguyễn Văn An).";
  return null;
}

/** Các lớp cho học sinh chọn; ghi thêm năm học khi có nhiều năm */
export async function classOptions(): Promise<ClassOption[]> {
  const classes = await db.class.findMany({
    orderBy: [{ schoolYear: "desc" }, { grade: "asc" }, { name: "asc" }],
    select: { id: true, name: true, schoolYear: true },
  });
  const manyYears = new Set(classes.map((c) => c.schoolYear)).size > 1;
  return classes.map((c) => ({ id: c.id, label: manyYears ? `${c.name} (${c.schoolYear})` : c.name }));
}

async function freeUsername(name: string) {
  const base = `hs.${slugify(name).replace(/-/g, ".").slice(0, 20).replace(/\.+$/, "")}`;
  for (;;) {
    const username = `${base}.${randomBytes(3).toString("hex").slice(0, 4)}`;
    if (!(await db.user.findUnique({ where: { username }, select: { id: true } }))) return username;
  }
}

/** Tìm hoặc tạo hồ sơ học sinh theo họ tên + lớp rồi mở phiên học */
export async function signInByName(rawName: string, rawClassId: string | null) {
  const fullName = normalizeName(rawName);
  const nameError = checkName(fullName);
  if (nameError) return { error: nameError };

  const classes = await db.class.findMany({ select: { id: true, name: true, schoolId: true } });
  const cls = rawClassId ? classes.find((c) => c.id === rawClassId) : undefined;
  if (classes.length && !cls) return { error: "Em chọn lớp của mình nhé." };

  let user = await db.user.findFirst({
    where: { role: "STUDENT", nameOnly: true, classId: cls?.id ?? null, fullName: { equals: fullName, mode: "insensitive" } },
    orderBy: { createdAt: "asc" },
  });
  if (user && !user.isActive) return { error: "Hồ sơ này đang bị khoá. Em báo thầy cô nhé." };

  if (!user) {
    const schoolId = cls?.schoolId ?? (await db.school.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true } }))?.id ?? null;
    user = await db.user.create({
      data: {
        fullName,
        username: await freeUsername(fullName),
        // Mật khẩu ngẫu nhiên không ai biết: hồ sơ này chỉ vào được bằng họ tên
        passwordHash: await hashPassword(randomBytes(24).toString("base64")),
        role: "STUDENT",
        nameOnly: true,
        classId: cls?.id ?? null,
        schoolId,
      },
    });
    await audit(user.id, "tao-ho-so-bang-ten");
  }

  await createSession({ userId: user.id, role: "STUDENT", fullName: user.fullName }, NAME_ONLY_MAX_AGE);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit(user.id, "vao-bang-ten");
  return { user: { fullName: user.fullName, className: cls?.name ?? null } };
}
