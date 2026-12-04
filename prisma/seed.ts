// Nạp dữ liệu khởi tạo: tài khoản mẫu, trường/lớp, địa điểm, cảnh 360°, điểm tương tác,
// chủ đề – tư liệu – câu hỏi trích từ Tài liệu GDĐP tỉnh Quảng Ngãi và tỉnh Kon Tum (cũ) lớp 6–9.
// Chạy lại an toàn: dùng mã cố định (upsert), không xoá bài làm của học sinh.
import fs from "node:fs";
import path from "node:path";
import { PrismaClient, type Level } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PLACES, type SeedPlace } from "./data/places";
import { EXTRA_QUESTIONS } from "./data/extra-questions";
import { SCENE_TITLES } from "./data/scene-titles";
import { needsFigure } from "../lib/utils";

const db = new PrismaClient();
const DATA = path.join(import.meta.dirname, "data");

type GFact = { text: string; page: number };
type GPlace = { name: string; kind: string; area: string; facts: GFact[] };
type GTopic = { code: string; title: string; pages: number[]; subject: string; summary: string; keyPoints: string[]; places: string[] };
type GKnowledge = { title: string; text: string; page: number; topic: string; places: string[] };
type GQuestion = {
  type: "mcq" | "essay";
  question: string;
  options?: string[];
  answer?: number;
  explanation?: string;
  rubric?: string;
  page: number;
  topic: string;
  place?: string;
  level: string;
};
type GBook = {
  key?: string; // mã sách dùng trong id seed; bộ Quảng Ngãi để trống (= lớp) để giữ id cũ
  grade: number;
  province?: string; // mặc định "Quảng Ngãi"
  source: string;
  topics: GTopic[];
  places: GPlace[];
  knowledge: GKnowledge[];
  questions: GQuestion[];
};

const provinceOf = (b: GBook) => b.province ?? "Quảng Ngãi";
const bookKey = (b: GBook) => b.key ?? String(b.grade);
const bookLabel = (b: GBook) => `Tài liệu GDĐP ${provinceOf(b)} lớp ${b.grade}`;

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function readJson<T>(file: string): T | null {
  const p = path.join(DATA, file);
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, "utf8")) as T;
}

/** Tìm địa điểm theo tên (khớp chính xác trước, sau đó khớp chứa) */
function matchPlace(name: string | undefined | null): SeedPlace | undefined {
  if (!name) return undefined;
  const n = norm(name);
  if (!n) return undefined;
  for (const p of PLACES) if (p.aliases.some((a) => norm(a) === n)) return p;
  for (const p of PLACES) if (p.aliases.some((a) => norm(a).length > 4 && (n.includes(norm(a)) || norm(a).includes(n)))) return p;
  return undefined;
}

const LEVEL: Record<string, Level> = { "nhan-biet": "NHAN_BIET", "thong-hieu": "THONG_HIEU", "van-dung": "VAN_DUNG" };
const SUBJECT: Record<string, string> = { "lich-su": "lich-su", "dia-ly": "dia-ly" };

async function seedAccounts() {
  const pw = {
    admin: process.env.SEED_ADMIN_PASSWORD || "QuanTri@360",
    teacher: process.env.SEED_TEACHER_PASSWORD || "GiaoVien@360",
    student: process.env.SEED_STUDENT_PASSWORD || "HocSinh@360",
  };
  const [hAdmin, hTeacher, hStudent] = await Promise.all([
    bcrypt.hash(pw.admin, 10),
    bcrypt.hash(pw.teacher, 10),
    bcrypt.hash(pw.student, 10),
  ]);

  const school =
    (await db.school.findFirst({ orderBy: { createdAt: "asc" } })) ??
    (await db.school.create({ data: { name: "Trường THCS thử nghiệm (đổi tên trong Quản trị)" } }));

  const year = "2026-2027";
  const classes = [];
  for (const [name, grade] of [["6A", 6], ["7A", 7], ["8A", 8], ["9A", 9]] as const) {
    classes.push(
      await db.class.upsert({
        where: { schoolId_name_schoolYear: { schoolId: school.id, name, schoolYear: year } },
        update: {},
        create: { name, grade, schoolYear: year, schoolId: school.id },
      }),
    );
  }

  const upsertUser = (username: string, fullName: string, role: "ADMIN" | "TEACHER" | "STUDENT", hash: string, classId?: string) =>
    db.user.upsert({
      where: { username },
      update: {},
      create: { username, fullName, role, passwordHash: hash, schoolId: school.id, classId },
    });

  await upsertUser("admin", "Quản trị viên", "ADMIN", hAdmin);
  const teacher = await upsertUser("giaovien", "Giáo viên mẫu", "TEACHER", hTeacher);
  for (const c of classes) {
    await db.classTeacher.upsert({
      where: { classId_teacherId: { classId: c.id, teacherId: teacher.id } },
      update: {},
      create: { classId: c.id, teacherId: teacher.id },
    });
  }
  const c8 = classes.find((c) => c.name === "8A")!;
  await upsertUser("hocsinh", "Học sinh mẫu", "STUDENT", hStudent, c8.id);
  for (const c of classes) {
    for (let i = 1; i <= 5; i++) {
      const u = `hs${c.name.toLowerCase()}${String(i).padStart(2, "0")}`;
      await upsertUser(u, `Học sinh ${c.name} số ${i}`, "STUDENT", hStudent, c.id);
    }
  }
  console.log("✓ Tài khoản mẫu, trường, 4 lớp");
}

function compileDescription(p: SeedPlace, books: GBook[]) {
  const byProvince = new Map<string, string[]>();
  const seen = new Set<string>();
  for (const b of books) {
    for (const gp of b.places) {
      if (/^huyen /.test(norm(gp.name))) continue;
      if (matchPlace(gp.name)?.slug !== p.slug) continue;
      for (const f of gp.facts) {
        const key = norm(f.text).slice(0, 60);
        if (seen.has(key)) continue;
        seen.add(key);
        const list = byProvince.get(provinceOf(b)) ?? [];
        list.push(`${f.text.replace(/\s*\(Hình [^)]*\)/g, "").trim()} (GDĐP lớp ${b.grade}, tr. ${f.page})`);
        byProvince.set(provinceOf(b), list);
      }
    }
  }
  const parts = [p.intro ?? p.summary];
  for (const [province, facts] of byProvince)
    parts.push(`Theo Tài liệu Giáo dục địa phương tỉnh ${province}:\n${facts.map((f) => `• ${f}`).join("\n")}`);
  return parts.join("\n\n");
}

async function seedPlaces(books: GBook[]) {
  for (const [i, p] of PLACES.entries()) {
    const data = {
      name: p.name,
      kind: p.kind,
      subjects: p.subjects,
      grades: p.grades,
      area: p.area,
      lat: p.lat,
      lng: p.lng,
      summary: p.summary,
      description: compileDescription(p, books),
      narration: p.narration ?? null,
      coverImage: p.cover ?? null,
      featured: !!p.featured,
      order: i,
    };
    await db.place.upsert({ where: { slug: p.slug }, update: data, create: { slug: p.slug, ...data } });
  }
  console.log(`✓ ${PLACES.length} địa điểm`);
}

type PanoInfo = { place: string; scene: string; width: number; height: number };
type HotspotFile = Record<
  string,
  {
    placeName?: string;
    scenes: {
      slug: string;
      title: string;
      defaultYaw?: number;
      defaultPitch?: number;
      hotspots: { type: "INFO" | "LINK"; yaw: number; pitch: number; title: string; content?: string; image?: string; target?: string; verify?: boolean }[];
    }[];
  }
>;

async function seedScenes() {
  const panos = readJson<PanoInfo[]>("../panoramas.json") ?? [];
  const hs = readJson<HotspotFile>("hotspots.json") ?? {};
  const places = await db.place.findMany({ select: { id: true, slug: true } });
  const placeId = new Map(places.map((p) => [p.slug, p.id]));

  // thứ tự cảnh: theo hotspots.json (lối đi tham quan), sau đó theo panoramas.json
  const orderOf = (place: string, scene: string) => {
    const idx = hs[place]?.scenes.findIndex((s) => s.slug === scene) ?? -1;
    return idx >= 0 ? idx : 100 + panos.findIndex((p) => p.place === place && p.scene === scene);
  };

  for (const p of panos) {
    const pid = placeId.get(p.place);
    if (!pid) continue;
    const meta = hs[p.place]?.scenes.find((s) => s.slug === p.scene);
    const ratio = p.width / p.height;
    const vaov = Math.abs(ratio - 2) < 0.03 ? null : Math.min(180, Math.round((360 / ratio) * 10) / 10);
    const id = `seed-s-${p.place}-${p.scene}`;
    const data = {
      placeId: pid,
      title: meta?.title ?? SCENE_TITLES[`${p.place}/${p.scene}`] ?? p.scene.replace(/-/g, " "),
      panoramaUrl: `/media/places/${p.place}/pano/${p.scene}.jpg`,
      thumbUrl: `/media/places/${p.place}/pano/${p.scene}-thumb.jpg`,
      haov: null,
      vaov,
      defaultYaw: meta?.defaultYaw ?? 0,
      defaultPitch: meta?.defaultPitch ?? 0,
      order: orderOf(p.place, p.scene),
    };
    await db.scene.upsert({ where: { id }, update: data, create: { id, ...data } });
  }

  let count = 0;
  for (const [place, info] of Object.entries(hs)) {
    for (const s of info.scenes) {
      const sceneId = `seed-s-${place}-${s.slug}`;
      if (!(await db.scene.findUnique({ where: { id: sceneId } }))) continue;
      await db.hotspot.deleteMany({ where: { sceneId, id: { startsWith: "seed-h-" } } });
      for (const [i, h] of s.hotspots.entries()) {
        const target = h.type === "LINK" && h.target ? `seed-s-${place}-${h.target}` : null;
        await db.hotspot.create({
          data: {
            id: `seed-h-${place}-${s.slug}-${i}`,
            sceneId,
            type: h.type,
            yaw: h.yaw,
            pitch: h.pitch,
            title: h.title,
            content: h.content ?? null,
            imageUrl: h.image ?? null,
            targetSceneId: target,
          },
        });
        count++;
      }
    }
  }
  console.log(`✓ ${panos.length} cảnh 360°, ${count} điểm tương tác`);
}

async function seedBooks(books: GBook[]) {
  const places = await db.place.findMany({ select: { id: true, slug: true } });
  const placeId = new Map(places.map((p) => [p.slug, p.id]));
  const topicPlace = new Map<string, string>();
  for (const p of PLACES) for (const t of p.topics ?? []) if (!topicPlace.has(t)) topicPlace.set(t, p.slug);

  let nk = 0;
  let nq = 0;
  for (const b of books) {
    const topicIds = new Map<string, string>();
    for (const t of b.topics) {
      const data = {
        grade: b.grade,
        title: t.title,
        subject: t.subject,
        summary: t.summary,
        keyPoints: t.keyPoints,
        pages: t.pages?.length ? `${t.pages[0]}–${t.pages[t.pages.length - 1]}` : null,
      };
      const row = await db.topic.upsert({ where: { code: t.code }, update: data, create: { code: t.code, ...data } });
      topicIds.set(t.code, row.id);
    }
    for (const [i, k] of b.knowledge.entries()) {
      const id = `seed-k-${bookKey(b)}-${i}`;
      const slug = k.places.map((n) => matchPlace(n)?.slug).find(Boolean);
      const data = {
        title: k.title,
        text: k.text,
        source: `${bookLabel(b)}, tr. ${k.page}`,
        grade: b.grade,
        page: k.page,
        placeId: slug ? placeId.get(slug) : null,
        topicId: topicIds.get(k.topic) ?? null,
      };
      await db.knowledgeChunk.upsert({ where: { id }, update: data, create: { id, ...data } });
      nk++;
    }
    for (const [i, q] of b.questions.entries()) {
      const id = `seed-q-${bookKey(b)}-${i}`;
      const topic = b.topics.find((t) => t.code === q.topic);
      const slug = matchPlace(q.place)?.slug ?? topicPlace.get(q.topic);
      const isMcq = q.type === "mcq";
      const data = {
        type: isMcq ? ("MCQ" as const) : ("ESSAY" as const),
        text: q.question,
        options: isMcq ? (q.options ?? []) : [],
        answerIndex: isMcq ? (q.answer ?? 0) : null,
        explanation: q.explanation ?? null,
        rubric: q.rubric ?? null,
        points: isMcq ? 1 : 2,
        level: LEVEL[q.level] ?? "NHAN_BIET",
        grade: b.grade,
        subject: topic ? (SUBJECT[topic.subject] ?? "gddp") : "gddp",
        source: `${bookLabel(b)}, tr. ${q.page}`,
        topicId: topicIds.get(q.topic) ?? null,
        placeId: slug ? (placeId.get(slug) ?? null) : null,
      };
      await db.question.upsert({ where: { id }, update: data, create: { id, ...data } });
      nq++;
    }
  }
  for (const [i, q] of EXTRA_QUESTIONS.entries()) {
    const id = `seed-x-${i}`;
    const data = {
      type: "MCQ" as const,
      text: q.text,
      options: q.options,
      answerIndex: q.answer,
      explanation: q.explanation,
      points: 1,
      level: q.level,
      grade: q.grade,
      subject: q.subject,
      source: q.source,
      placeId: placeId.get(q.place) ?? null,
    };
    await db.question.upsert({ where: { id }, update: data, create: { id, ...data } });
    nq++;
  }
  console.log(`✓ ${books.reduce((a, b) => a + b.topics.length, 0)} chủ đề, ${nk} đoạn tư liệu, ${nq} câu hỏi`);
}

type PhotoRow = { file: string; place: string; title: string; caption?: string };

async function seedMedia() {
  const photos = readJson<PhotoRow[]>("photos.json") ?? [];
  const places = await db.place.findMany({ select: { id: true, slug: true } });
  const placeId = new Map(places.map((p) => [p.slug, p.id]));
  await db.media.deleteMany({ where: { id: { startsWith: "seed-m-" } } });
  for (const [i, ph] of photos.entries()) {
    const pid = placeId.get(ph.place);
    if (!pid) continue;
    await db.media.create({
      data: {
        id: `seed-m-${i}`,
        placeId: pid,
        kind: "image",
        url: ph.file,
        thumbUrl: ph.file.replace(/\.jpg$/, "-thumb.jpg"),
        title: ph.title,
        caption: ph.caption ?? null,
        order: i,
      },
    });
  }
  // ảnh bìa cho địa điểm chưa có
  const covers = readJson<Record<string, string>>("covers.json") ?? {};
  for (const [slug, url] of Object.entries(covers)) {
    await db.place.updateMany({ where: { slug, coverImage: null }, data: { coverImage: url } });
  }
  console.log(`✓ ${photos.length} ảnh tư liệu`);
}

/** Một nhiệm vụ mẫu cho lớp 8A để thử luồng học sinh – giáo viên (chỉ tạo khi chưa có) */
async function seedDemoAssignment() {
  const id = "seed-a-1";
  if (await db.assignment.findUnique({ where: { id } })) return;
  const teacher = await db.user.findUnique({ where: { username: "giaovien" } });
  const cls = await db.class.findFirst({ where: { name: "8A" }, orderBy: { createdAt: "asc" } });
  const places = await db.place.findMany({
    where: { slug: { in: ["bao-tang-tong-hop-quang-ngai", "van-hoa-sa-huynh"] } },
    select: { id: true, slug: true },
  });
  if (!teacher || !cls || places.length < 2) return;
  const museum = places.find((p) => p.slug === "bao-tang-tong-hop-quang-ngai")!;
  const sh = places.find((p) => p.slug === "van-hoa-sa-huynh")!;
  const mcq = await db.question.findMany({
    where: { type: "MCQ", isActive: true, placeId: { in: [museum.id, sh.id] } },
    orderBy: { id: "asc" },
    select: { id: true, text: true },
  }).then((l) => l.filter((q) => !needsFigure(q.text)));
  const essay = (
    await db.question.findMany({ where: { type: "ESSAY", placeId: { in: [museum.id, sh.id] } }, orderBy: { id: "asc" }, select: { id: true, text: true } })
  ).find((q) => !needsFigure(q.text));
  const pre = mcq.filter((_, i) => i % 2 === 0).slice(0, 5);
  const post = mcq.filter((_, i) => i % 2 === 1).slice(0, 5);
  const due = new Date();
  due.setDate(due.getDate() + 14);
  await db.assignment.create({
    data: {
      id,
      title: "Khám phá Bảo tàng Tổng hợp và văn hoá Sa Huỳnh",
      description:
        "Em làm bài kiểm tra đầu vào, sau đó tham quan 360° Bảo tàng Tổng hợp tỉnh Quảng Ngãi và Nhà trưng bày Văn hoá Sa Huỳnh. Hỏi Trợ lý AI khi chưa hiểu, rồi làm bài kiểm tra sau trải nghiệm.",
      classId: cls.id,
      teacherId: teacher.id,
      dueAt: due,
      places: { create: [{ placeId: museum.id, order: 0 }, { placeId: sh.id, order: 1 }] },
      questions: {
        create: [
          ...pre.map((q, i) => ({ questionId: q.id, phase: "PRE" as const, order: i })),
          ...post.map((q, i) => ({ questionId: q.id, phase: "POST" as const, order: i })),
          ...(essay ? [{ questionId: essay.id, phase: "POST" as const, order: post.length }] : []),
        ],
      },
    },
  });
  console.log(`✓ Nhiệm vụ mẫu lớp 8A (${pre.length} câu đầu vào, ${post.length + (essay ? 1 : 0)} câu sau)`);
}

async function main() {
  const files = [6, 7, 8, 9].flatMap((g) => [`gddp${g}.json`, `gddp-kt${g}.json`]);
  const books = files.map((f) => readJson<GBook>(f)).filter((b): b is GBook => !!b);
  await seedAccounts();
  await seedPlaces(books);
  await seedScenes();
  await seedBooks(books);
  await seedMedia();
  await seedDemoAssignment();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
