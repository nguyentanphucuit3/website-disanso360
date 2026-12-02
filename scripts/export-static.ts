// Xuất phần dữ liệu công khai (địa điểm, cảnh 360°, ảnh tư liệu, câu hỏi trắc nghiệm, tư liệu cho Trợ lý AI)
// từ cơ sở dữ liệu trên máy ra lib/static-data/snapshot.json.
// Khi chưa gắn cơ sở dữ liệu (bản trưng bày trên Vercel), website đọc tệp này thay cho cơ sở dữ liệu.
//
// Chạy lại sau khi sửa nội dung trong khu quản trị trên máy: npm run data:static

import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const OUT = path.join(process.cwd(), "lib", "static-data", "snapshot.json");

/** Bỏ ngày tạo/sửa: trang công khai không dùng, và JSON không giữ được kiểu Date */
function noDates<T extends object>(o: T) {
  const { createdAt: _c, updatedAt: _u, ...rest } = o as T & { createdAt?: unknown; updatedAt?: unknown };
  return rest;
}

async function main() {
  const [school, places, questions, chunks, topics, sceneCount, questionCount, knowledgeCount] = await Promise.all([
    db.school.findFirst({ orderBy: { createdAt: "asc" }, select: { name: true } }),
    db.place.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ featured: "desc" }, { order: "asc" }],
      include: {
        scenes: { orderBy: { order: "asc" }, include: { hotspots: true } },
        media: { where: { kind: "image" }, orderBy: { order: "asc" } },
      },
    }),
    db.question.findMany({
      where: { isActive: true, type: "MCQ", place: { status: "PUBLISHED" } },
      select: { id: true, text: true, options: true, answerIndex: true, explanation: true, level: true, source: true, placeId: true, type: true },
    }),
    db.knowledgeChunk.findMany({ include: { place: { select: { slug: true, name: true } } } }),
    db.topic.findMany(),
    db.scene.count(),
    db.question.count({ where: { isActive: true } }),
    db.knowledgeChunk.count(),
  ]);

  const snapshot = {
    exportedAt: new Date().toISOString(),
    // tên tạm của dữ liệu mẫu thì bỏ: bản trưng bày không có khu quản trị để đổi
    schoolName: school && !school.name.includes("đổi tên trong Quản trị") ? school.name : null,
    stats: { sceneCount, questionCount, knowledgeCount },
    places: places.map((p) => ({ ...noDates(p), media: p.media.map(noDates) })),
    questions,
    chunks: chunks.map(noDates),
    topics: topics.map(noDates),
  };

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(snapshot));
  const kb = Math.round(fs.statSync(OUT).size / 1024);
  console.log(
    `Đã xuất ${places.length} địa điểm, ${places.reduce((n, p) => n + p.scenes.length, 0)} cảnh 360°, ` +
      `${questions.length} câu trắc nghiệm, ${chunks.length} đoạn tư liệu, ${topics.length} chủ đề → ${path.relative(process.cwd(), OUT)} (${kb} KB)`,
  );
}

main().finally(() => db.$disconnect());
