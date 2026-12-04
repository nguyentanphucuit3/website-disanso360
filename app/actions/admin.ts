"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import ExcelJS from "exceljs";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertRole, hashPassword } from "@/lib/auth";
import { audit } from "@/lib/activity";
import { invalidateSearchIndex } from "@/lib/search";
import { removeFile } from "@/lib/storage";
import { PLACE_KINDS, SUBJECTS } from "@/lib/constants";
import { slugify } from "@/lib/utils";
import type { FormState } from "./auth";

// Quản trị: tài khoản, trường – lớp, địa điểm, ảnh 360°, điểm tương tác, tri thức, phản hồi

const admin = () => assertRole("ADMIN");
const refreshSite = () => revalidatePath("/", "layout");

// ───────── Tài khoản ─────────

const PW_CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
async function makePassword() {
  return Array.from({ length: 8 }, () => PW_CHARS[randomInt(PW_CHARS.length)]).join("");
}

const Username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,32}$/, "Tên đăng nhập 3–32 kí tự: chữ không dấu, số, dấu chấm, gạch.");
const RoleSchema = z.enum(["STUDENT", "TEACHER", "ADMIN"]);

async function defaultSchoolId() {
  const s = (await db.school.findFirst({ orderBy: { createdAt: "asc" } })) ?? (await db.school.create({ data: { name: "Trường THCS" } }));
  return s.id;
}

export async function createUser(_: FormState, fd: FormData): Promise<FormState> {
  const me = await admin();
  const parsed = z
    .object({
      fullName: z.string().trim().min(2, "Nhập họ tên").max(80),
      username: Username,
      password: z.string().max(64).optional(),
      role: RoleSchema,
      classId: z.string().max(40).optional(),
    })
    .safeParse({
      fullName: fd.get("fullName"),
      username: fd.get("username"),
      password: fd.get("password") || undefined,
      role: fd.get("role"),
      classId: fd.get("classId") || undefined,
    });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (d.password && d.password.length < 6) return { error: "Mật khẩu cần ít nhất 6 kí tự." };
  if (await db.user.findUnique({ where: { username: d.username } })) return { error: `Tên đăng nhập "${d.username}" đã có.` };
  const password = d.password || (await makePassword());
  const user = await db.user.create({
    data: {
      fullName: d.fullName,
      username: d.username,
      role: d.role,
      passwordHash: await hashPassword(password),
      schoolId: await defaultSchoolId(),
      classId: d.role === "STUDENT" ? d.classId || null : null,
    },
  });
  if (d.role === "TEACHER" && d.classId) {
    await db.classTeacher.create({ data: { classId: d.classId, teacherId: user.id } });
  }
  await audit(me.id, "tao-tai-khoan", user.id, { username: d.username, role: d.role });
  revalidatePath("/quan-tri/tai-khoan");
  return { ok: d.password ? `Đã tạo tài khoản ${d.username}.` : `Đã tạo tài khoản ${d.username} – mật khẩu: ${password}` };
}

export async function updateUser(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const me = await admin();
  const parsed = z
    .object({ fullName: z.string().trim().min(2).max(80), role: RoleSchema, classId: z.string().max(40).optional() })
    .safeParse({ fullName: fd.get("fullName"), role: fd.get("role"), classId: fd.get("classId") || undefined });
  if (!parsed.success) return { error: "Thông tin chưa hợp lệ." };
  if (id === me.id && parsed.data.role !== "ADMIN") return { error: "Không thể tự bỏ quyền quản trị của chính mình." };
  await db.user.update({
    where: { id },
    data: { fullName: parsed.data.fullName, role: parsed.data.role, classId: parsed.data.role === "STUDENT" ? parsed.data.classId || null : null },
  });
  await audit(me.id, "sua-tai-khoan", id);
  revalidatePath("/quan-tri/tai-khoan");
  return { ok: "Đã lưu." };
}

/** Đặt lại mật khẩu ngẫu nhiên, trả về để quản trị viên báo cho người dùng */
export async function resetPassword(id: string) {
  const me = await admin();
  const password = await makePassword();
  // Học sinh vào bằng họ tên được đặt mật khẩu thì thành tài khoản thường, đăng nhập bằng tên đăng nhập + mật khẩu
  await db.user.update({ where: { id }, data: { passwordHash: await hashPassword(password), nameOnly: false } });
  await audit(me.id, "dat-lai-mat-khau", id);
  return { password };
}

export async function toggleUser(id: string) {
  const me = await admin();
  if (id === me.id) throw new Error("Không thể tự khoá tài khoản của mình.");
  const u = await db.user.findUniqueOrThrow({ where: { id }, select: { isActive: true } });
  await db.user.update({ where: { id }, data: { isActive: !u.isActive } });
  await audit(me.id, u.isActive ? "khoa-tai-khoan" : "mo-tai-khoan", id);
  revalidatePath("/quan-tri/tai-khoan");
}

export type ImportRow = { row: number; fullName: string; username: string; password?: string; role: string; className?: string; status: "tao-moi" | "bo-qua" | "loi"; note?: string };
export type ImportState = { error?: string; rows?: ImportRow[] } | undefined;

const norm = (s: unknown) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();

function cellText(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") {
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("text" in v) return String(v.text);
    if ("result" in v) return String(v.result ?? "");
  }
  return String(v);
}

const ROLE_WORDS: Record<string, "STUDENT" | "TEACHER" | "ADMIN"> = {
  "hoc sinh": "STUDENT",
  hs: "STUDENT",
  student: "STUDENT",
  "giao vien": "TEACHER",
  gv: "TEACHER",
  teacher: "TEACHER",
  "quan tri": "ADMIN",
  admin: "ADMIN",
};

/** Nhập tài khoản từ Excel: Họ và tên | Tên đăng nhập | Mật khẩu | Vai trò | Lớp */
export async function importUsers(_: ImportState, fd: FormData): Promise<ImportState> {
  const me = await admin();
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Chọn tệp Excel (.xlsx)." };
  if (file.size > 5 * 1024 * 1024) return { error: "Tệp lớn hơn 5 MB." };

  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(await file.arrayBuffer());
  } catch {
    return { error: "Không đọc được tệp. Hãy lưu dưới dạng .xlsx (Excel Workbook)." };
  }
  const ws = wb.worksheets[0];
  if (!ws) return { error: "Tệp không có trang tính nào." };

  // Tìm dòng tiêu đề trong 5 dòng đầu
  let headerRow = 0;
  const col: Record<string, number> = {};
  for (let r = 1; r <= Math.min(5, ws.rowCount) && !headerRow; r++) {
    ws.getRow(r).eachCell((c, i) => {
      const t = norm(cellText(c.value));
      if (/ho( va)? ten/.test(t)) col.name = i;
      else if (/ten dang nhap|tai khoan|username/.test(t)) col.username = i;
      else if (/mat khau|password/.test(t)) col.password = i;
      else if (/vai tro|chuc vu|role/.test(t)) col.role = i;
      else if (/^lop|lop day|lop phu trach/.test(t)) col.className = i;
    });
    if (col.name) headerRow = r;
  }
  if (!headerRow) return { error: 'Không thấy cột "Họ và tên". Hãy dùng tệp mẫu.' };

  const schoolId = await defaultSchoolId();
  const year = (await db.class.findFirst({ orderBy: { schoolYear: "desc" }, select: { schoolYear: true } }))?.schoolYear ?? "2026-2027";
  const classes = new Map((await db.class.findMany({ where: { schoolId, schoolYear: year } })).map((c) => [norm(c.name), c]));
  const existing = await db.user.findMany({ select: { username: true, fullName: true, role: true, classId: true, teaching: { select: { classId: true } } } });
  const taken = new Set(existing.map((u) => u.username));
  // khoá "vai trò|lớp|họ tên" để nhập lại cùng tệp không tạo tài khoản trùng
  const personKey = (role: string, classId: string | null | undefined, name: string) => `${role}|${classId ?? ""}|${norm(name)}`;
  const people = new Set(existing.flatMap((u) => (u.role === "TEACHER" && u.teaching.length ? u.teaching.map((t) => personKey(u.role, t.classId, u.fullName)) : [personKey(u.role, u.classId, u.fullName)])));
  const rows: ImportRow[] = [];

  const last = Math.min(ws.rowCount, headerRow + 1000);
  for (let r = headerRow + 1; r <= last; r++) {
    const row = ws.getRow(r);
    const get = (k: string) => (col[k] ? cellText(row.getCell(col[k]).value).trim() : "");
    const fullName = get("name").replace(/\s+/g, " ");
    if (!fullName) continue;
    const role = ROLE_WORDS[norm(get("role"))] ?? "STUDENT";
    let username = get("username").toLowerCase();
    const className = get("className").toUpperCase().replace(/\s+/g, "");
    const result: ImportRow = { row: r, fullName, username, role, className: className || undefined, status: "tao-moi" };

    if (!username) {
      if (people.has(personKey(role, classes.get(norm(className))?.id, fullName))) {
        rows.push({ ...result, status: "bo-qua", note: "Đã có người cùng họ tên trong lớp này. Nếu là người khác, hãy ghi tên đăng nhập riêng." });
        continue;
      }
      // tạo tên đăng nhập từ họ tên: "Nguyễn Văn An" → "annv" (tên + chữ đầu họ, đệm) + số nếu trùng
      const parts = slugify(fullName).split("-");
      const base = `${parts.at(-1)}${parts.slice(0, -1).map((p) => p[0]).join("")}`.slice(0, 24) || "hocsinh";
      username = base;
      for (let i = 2; taken.has(username); i++) username = `${base}${i}`;
      result.username = username;
    } else if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      rows.push({ ...result, status: "loi", note: "Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm, gạch (3–32 kí tự)" });
      continue;
    } else if (taken.has(username)) {
      rows.push({ ...result, status: "bo-qua", note: "Tên đăng nhập đã tồn tại" });
      continue;
    }

    let cls = className ? classes.get(norm(className)) : undefined;
    if (className && !cls) {
      const grade = Number(className.match(/^[6-9]/)?.[0]);
      if (!grade) {
        rows.push({ ...result, status: "loi", note: `Lớp "${className}" không hợp lệ (phải bắt đầu bằng 6–9)` });
        continue;
      }
      cls = await db.class.create({ data: { name: className, grade, schoolYear: year, schoolId } });
      classes.set(norm(className), cls);
    }

    const password = get("password") || (await makePassword());
    if (password.length < 6) {
      rows.push({ ...result, status: "loi", note: "Mật khẩu cần ít nhất 6 kí tự" });
      continue;
    }
    const user = await db.user.create({
      data: { fullName, username, role, passwordHash: await hashPassword(password), schoolId, classId: role === "STUDENT" ? (cls?.id ?? null) : null },
    });
    if (role === "TEACHER" && cls) await db.classTeacher.create({ data: { classId: cls.id, teacherId: user.id } });
    taken.add(username);
    people.add(personKey(role, cls?.id, fullName));
    rows.push({ ...result, password });
  }
  if (!rows.length) return { error: "Không có dòng dữ liệu nào bên dưới tiêu đề." };
  await audit(me.id, "nhap-tai-khoan", undefined, { created: rows.filter((r) => r.status === "tao-moi").length, total: rows.length });
  revalidatePath("/quan-tri", "layout");
  return { rows };
}

// ───────── Trường – lớp ─────────

export async function saveSchool(_: FormState, fd: FormData): Promise<FormState> {
  const me = await admin();
  const name = String(fd.get("name") ?? "").trim();
  const address = String(fd.get("address") ?? "").trim();
  if (name.length < 3 || name.length > 160) return { error: "Tên trường từ 3 đến 160 kí tự." };
  const id = await defaultSchoolId();
  await db.school.update({ where: { id }, data: { name, address: address || null } });
  await audit(me.id, "sua-truong", id);
  refreshSite();
  return { ok: "Đã lưu thông tin trường." };
}

export async function createClass(_: FormState, fd: FormData): Promise<FormState> {
  const me = await admin();
  const name = String(fd.get("name") ?? "").trim().toUpperCase().replace(/\s+/g, "");
  const schoolYear = String(fd.get("schoolYear") ?? "").trim();
  const grade = Number(name.match(/^[6-9]/)?.[0]);
  if (!grade || name.length > 10) return { error: 'Tên lớp phải bắt đầu bằng khối 6–9, ví dụ "8A".' };
  if (!/^\d{4}-\d{4}$/.test(schoolYear)) return { error: 'Năm học dạng "2026-2027".' };
  const schoolId = await defaultSchoolId();
  if (await db.class.findFirst({ where: { schoolId, name, schoolYear } })) return { error: `Lớp ${name} năm học ${schoolYear} đã có.` };
  const c = await db.class.create({ data: { name, grade, schoolYear, schoolId } });
  await audit(me.id, "tao-lop", c.id, { name });
  revalidatePath("/quan-tri", "layout");
  return { ok: `Đã tạo lớp ${name}.` };
}

export async function deleteClass(id: string) {
  const me = await admin();
  const c = await db.class.findUniqueOrThrow({ where: { id }, include: { _count: { select: { students: true, assignments: true } } } });
  if (c._count.students || c._count.assignments) throw new Error("Lớp còn học sinh hoặc nhiệm vụ, không xoá được.");
  await db.class.delete({ where: { id } });
  await audit(me.id, "xoa-lop", id, { name: c.name });
  revalidatePath("/quan-tri", "layout");
}

export async function setClassTeachers(classId: string, fd: FormData) {
  const me = await admin();
  const ids = fd.getAll("teacherIds").map(String).slice(0, 50);
  const valid = await db.user.findMany({ where: { id: { in: ids }, role: { in: ["TEACHER", "ADMIN"] } }, select: { id: true } });
  await db.$transaction([
    db.classTeacher.deleteMany({ where: { classId } }),
    db.classTeacher.createMany({ data: valid.map((t) => ({ classId, teacherId: t.id })) }),
  ]);
  await audit(me.id, "phan-cong-gv", classId, { teachers: valid.length });
  revalidatePath("/quan-tri", "layout");
}

// ───────── Địa điểm ─────────

const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").replace(",", ".").trim();
  return s === "" ? null : Number(s);
};

export async function savePlace(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const me = await admin();
  const parsed = z
    .object({
      name: z.string().trim().min(3, "Nhập tên địa điểm").max(160),
      slug: z.string().trim().max(80).optional(),
      kind: z.enum(Object.keys(PLACE_KINDS) as [string, ...string[]]),
      subjects: z.array(z.enum(Object.keys(SUBJECTS) as [string, ...string[]])).max(3),
      grades: z.array(z.coerce.number().int().min(6).max(9)).max(4),
      area: z.string().trim().max(120).optional(),
      address: z.string().trim().max(240).optional(),
      lat: z.number().min(-90).max(90).nullable(),
      lng: z.number().min(-180).max(180).nullable(),
      summary: z.string().trim().min(10, "Tóm tắt cần ít nhất 10 kí tự").max(400),
      description: z.string().trim().min(20, "Nội dung giới thiệu cần ít nhất 20 kí tự").max(20000),
      narration: z.string().trim().max(5000).optional(),
      coverImage: z.string().trim().max(500).optional(),
      videoUrl: z.union([z.string().trim().url("Đường dẫn video không hợp lệ").max(500), z.literal("")]).optional(),
      status: z.enum(["DRAFT", "PUBLISHED"]),
      featured: z.boolean(),
      order: z.coerce.number().int().min(0).max(999),
    })
    .safeParse({
      name: fd.get("name"),
      slug: fd.get("slug") || undefined,
      kind: fd.get("kind"),
      subjects: fd.getAll("subjects"),
      grades: fd.getAll("grades"),
      area: fd.get("area") || undefined,
      address: fd.get("address") || undefined,
      lat: num(fd.get("lat")),
      lng: num(fd.get("lng")),
      summary: fd.get("summary"),
      description: fd.get("description"),
      narration: fd.get("narration") || undefined,
      coverImage: fd.get("coverImage") || undefined,
      videoUrl: fd.get("videoUrl") || undefined,
      status: fd.get("status"),
      featured: fd.get("featured") === "1",
      order: fd.get("order") || 0,
    });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if ((d.lat === null) !== (d.lng === null) || Number.isNaN(d.lat) || Number.isNaN(d.lng)) return { error: "Nhập đủ cả vĩ độ và kinh độ (hoặc để trống cả hai)." };
  const slug = slugify(d.slug || d.name).slice(0, 80);
  if (!slug) return { error: "Không tạo được đường dẫn từ tên địa điểm." };
  const clash = await db.place.findUnique({ where: { slug }, select: { id: true } });
  if (clash && clash.id !== id) return { error: `Đường dẫn "${slug}" đã được dùng cho địa điểm khác.` };

  const data = {
    name: d.name,
    slug,
    kind: d.kind,
    subjects: d.subjects,
    grades: [...new Set(d.grades)].sort(),
    area: d.area || null,
    address: d.address || null,
    lat: d.lat,
    lng: d.lng,
    summary: d.summary,
    description: d.description,
    narration: d.narration || null,
    coverImage: d.coverImage || null,
    videoUrl: d.videoUrl || null,
    status: d.status as "DRAFT" | "PUBLISHED",
    featured: d.featured,
    order: d.order,
  };
  let placeId = id;
  if (id) {
    await db.place.update({ where: { id }, data });
    await audit(me.id, "sua-dia-diem", id);
  } else {
    placeId = (await db.place.create({ data })).id;
    await audit(me.id, "tao-dia-diem", placeId, { name: d.name });
  }
  invalidateSearchIndex();
  refreshSite();
  if (!id) redirect(`/quan-tri/dia-diem/${placeId}`);
  return { ok: "Đã lưu địa điểm." };
}

export async function deletePlace(id: string) {
  const me = await admin();
  const p = await db.place.findUniqueOrThrow({ where: { id }, include: { scenes: { select: { panoramaUrl: true, thumbUrl: true } }, media: { select: { url: true, thumbUrl: true } } } });
  await db.place.delete({ where: { id } });
  await Promise.all([...p.scenes.flatMap((s) => [s.panoramaUrl, s.thumbUrl]), ...p.media.flatMap((m) => [m.url, m.thumbUrl]), p.coverImage].map(removeFile));
  await audit(me.id, "xoa-dia-diem", id, { name: p.name });
  invalidateSearchIndex();
  refreshSite();
  redirect("/quan-tri/dia-diem");
}

// ───────── Cảnh 360° ─────────

const SceneInput = z.object({
  title: z.string().trim().min(2).max(120),
  panoramaUrl: z.string().trim().min(1).max(500),
  thumbUrl: z.string().trim().max(500).nullable(),
  haov: z.number().min(30).max(360).nullable(),
});

export async function addScene(placeId: string, input: z.input<typeof SceneInput>) {
  const me = await admin();
  const d = SceneInput.parse(input);
  const order = (await db.scene.count({ where: { placeId } })) + 1;
  const s = await db.scene.create({ data: { ...d, haov: d.haov === 360 ? null : d.haov, placeId, order } });
  await audit(me.id, "them-canh-360", s.id);
  refreshSite();
  return s.id;
}

const SceneUpdate = z.object({
  title: z.string().trim().min(2).max(120),
  haov: z.number().min(30).max(360).nullable(),
  defaultYaw: z.number().min(-180).max(180),
  defaultPitch: z.number().min(-90).max(90),
});

export async function updateScene(id: string, input: z.input<typeof SceneUpdate>) {
  const me = await admin();
  const d = SceneUpdate.parse(input);
  await db.scene.update({ where: { id }, data: { ...d, haov: d.haov === 360 ? null : d.haov } });
  await audit(me.id, "sua-canh-360", id);
  refreshSite();
}

export async function moveScene(id: string, dir: -1 | 1) {
  await admin();
  const s = await db.scene.findUniqueOrThrow({ where: { id } });
  const list = await db.scene.findMany({ where: { placeId: s.placeId }, orderBy: [{ order: "asc" }, { id: "asc" }], select: { id: true } });
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await db.$transaction(list.map((x, k) => db.scene.update({ where: { id: x.id }, data: { order: k + 1 } })));
  refreshSite();
}

export async function deleteScene(id: string) {
  const me = await admin();
  const s = await db.scene.delete({ where: { id } });
  await Promise.all([removeFile(s.panoramaUrl), removeFile(s.thumbUrl)]);
  await audit(me.id, "xoa-canh-360", id, { title: s.title });
  refreshSite();
}

// ───────── Điểm tương tác ─────────

const HotspotInput = z
  .object({
    type: z.enum(["INFO", "LINK"]),
    yaw: z.number().min(-180).max(180),
    pitch: z.number().min(-90).max(90),
    title: z.string().trim().min(2, "Nhập tiêu đề điểm tương tác").max(160),
    content: z.string().trim().max(5000).nullable(),
    imageUrl: z.string().trim().max(500).nullable(),
    videoUrl: z.union([z.string().trim().url().max(500), z.literal("")]).nullable(),
    targetSceneId: z.string().max(80).nullable(),
  })
  .refine((h) => h.type !== "LINK" || h.targetSceneId, { message: "Chọn cảnh sẽ chuyển tới." });

export async function saveHotspot(sceneId: string, id: string | null, input: z.input<typeof HotspotInput>) {
  const me = await admin();
  const parsed = HotspotInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const data = {
    ...d,
    content: d.content || null,
    imageUrl: d.imageUrl || null,
    videoUrl: d.videoUrl || null,
    targetSceneId: d.type === "LINK" ? d.targetSceneId : null,
    yaw: Math.round(d.yaw * 10) / 10,
    pitch: Math.round(d.pitch * 10) / 10,
  };
  const h = id ? await db.hotspot.update({ where: { id }, data }) : await db.hotspot.create({ data: { ...data, sceneId } });
  await audit(me.id, id ? "sua-diem-tuong-tac" : "them-diem-tuong-tac", h.id);
  refreshSite();
  return { id: h.id };
}

export async function deleteHotspot(id: string) {
  const me = await admin();
  await db.hotspot.delete({ where: { id } });
  await audit(me.id, "xoa-diem-tuong-tac", id);
  refreshSite();
}

// ───────── Ảnh tư liệu ─────────

export async function addMedia(placeId: string, input: { url: string; thumbUrl: string | null; title: string; caption?: string }) {
  const me = await admin();
  const d = z
    .object({ url: z.string().min(1).max(500), thumbUrl: z.string().max(500).nullable(), title: z.string().trim().min(1).max(200), caption: z.string().trim().max(1000).optional() })
    .parse(input);
  const order = (await db.media.count({ where: { placeId } })) + 1;
  await db.media.create({ data: { placeId, kind: "image", url: d.url, thumbUrl: d.thumbUrl, title: d.title, caption: d.caption || null, order } });
  await audit(me.id, "them-anh", placeId);
  refreshSite();
}

export async function updateMedia(id: string, input: { title: string; caption: string }) {
  await admin();
  const d = z.object({ title: z.string().trim().min(1).max(200), caption: z.string().trim().max(1000) }).parse(input);
  await db.media.update({ where: { id }, data: { title: d.title, caption: d.caption || null } });
  refreshSite();
}

export async function deleteMedia(id: string) {
  const me = await admin();
  const m = await db.media.delete({ where: { id } });
  await Promise.all([removeFile(m.url), removeFile(m.thumbUrl)]);
  await audit(me.id, "xoa-anh", id);
  refreshSite();
}

// ───────── Tri thức cho Trợ lý AI ─────────

export async function saveKnowledge(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const me = await admin();
  const parsed = z
    .object({
      title: z.string().trim().min(3, "Nhập tiêu đề").max(200),
      text: z.string().trim().min(20, "Nội dung cần ít nhất 20 kí tự").max(8000),
      source: z.string().trim().max(240).optional(),
      grade: z.coerce.number().int().min(6).max(9).optional(),
      placeId: z.string().max(40).optional(),
    })
    .safeParse({
      title: fd.get("title"),
      text: fd.get("text"),
      source: fd.get("source") || undefined,
      grade: fd.get("grade") || undefined,
      placeId: fd.get("placeId") || undefined,
    });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const data = { title: d.title, text: d.text, source: d.source || null, grade: d.grade ?? null, placeId: d.placeId || null };
  if (id) await db.knowledgeChunk.update({ where: { id }, data });
  else id = (await db.knowledgeChunk.create({ data })).id;
  await audit(me.id, "luu-tri-thuc", id);
  invalidateSearchIndex();
  revalidatePath("/quan-tri/tri-thuc");
  redirect("/quan-tri/tri-thuc");
}

export async function deleteKnowledge(id: string) {
  const me = await admin();
  await db.knowledgeChunk.delete({ where: { id } });
  await audit(me.id, "xoa-tri-thuc", id);
  invalidateSearchIndex();
  revalidatePath("/quan-tri/tri-thuc");
}

// ───────── Phản hồi ─────────

export async function setFeedbackStatus(id: string, status: "moi" | "da-xem" | "da-xu-ly") {
  await admin();
  z.enum(["moi", "da-xem", "da-xu-ly"]).parse(status);
  await db.feedback.update({ where: { id }, data: { status } });
  revalidatePath("/quan-tri/phan-hoi");
}
