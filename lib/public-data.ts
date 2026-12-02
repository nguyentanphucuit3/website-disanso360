import "server-only";
import { db } from "./db";
import { snapshot, staticMode, type StaticPlace } from "./static-data";

// Dữ liệu cho các trang công khai (trang chủ, khám phá, tham quan 360°, giới thiệu, Trợ lý AI).
// Có cơ sở dữ liệu thì truy vấn như thường; chưa có thì đọc dữ liệu tĩnh (bản trưng bày).

export type PlaceSummary = Omit<StaticPlace, "scenes" | "media"> & { sceneCount: number };
export type PlaceDetail = StaticPlace & { questionCount: number };

const ORDER = [{ featured: "desc" as const }, { order: "asc" as const }];

function summarize({ scenes, media: _media, ...p }: StaticPlace): PlaceSummary {
  return { ...p, sceneCount: scenes.length };
}

/** Các địa điểm đã công bố, nổi bật trước */
export async function listPlaces(): Promise<PlaceSummary[]> {
  if (staticMode()) return snapshot.places.map(summarize);
  const all = await db.place.findMany({
    where: { status: "PUBLISHED" },
    orderBy: ORDER,
    include: { _count: { select: { scenes: true } } },
  });
  return all.map(({ _count, ...p }) => ({ ...p, sceneCount: _count.scenes }));
}

/** Số liệu tổng quát hiện ở trang chủ, giới thiệu, Trợ lý AI */
export async function siteStats() {
  if (staticMode()) return { places: snapshot.places.length, ...snapshot.stats };
  const [places, sceneCount, questionCount, knowledgeCount] = await Promise.all([
    db.place.count({ where: { status: "PUBLISHED" } }),
    db.scene.count(),
    db.question.count({ where: { isActive: true } }),
    db.knowledgeChunk.count(),
  ]);
  return { places, sceneCount, questionCount, knowledgeCount };
}

export async function schoolName(): Promise<string | null> {
  if (staticMode()) return snapshot.schoolName;
  const s = await db.school.findFirst({ orderBy: { createdAt: "asc" }, select: { name: true } });
  return s?.name ?? null;
}

/** Một địa điểm kèm cảnh 360°, điểm tương tác, ảnh tư liệu và số câu thử thách */
export async function getPlaceBySlug(slug: string): Promise<PlaceDetail | null> {
  if (staticMode()) {
    const p = snapshot.places.find((x) => x.slug === slug);
    return p ? { ...p, questionCount: snapshot.questions.filter((q) => q.placeId === p.id).length } : null;
  }
  const p = await db.place.findUnique({
    where: { slug },
    include: {
      scenes: { orderBy: { order: "asc" }, include: { hotspots: true } },
      media: { where: { kind: "image" }, orderBy: { order: "asc" } },
      _count: { select: { questions: { where: { isActive: true, type: "MCQ" } } } },
    },
  });
  if (!p) return null;
  const { _count, ...rest } = p;
  return { ...rest, questionCount: _count.questions };
}

/** Gợi ý địa điểm khác ở cuối trang tham quan */
export async function otherPlaces(placeId: string, n = 3): Promise<PlaceSummary[]> {
  if (staticMode()) return snapshot.places.filter((p) => p.id !== placeId).slice(0, n).map(summarize);
  const list = await db.place.findMany({
    where: { status: "PUBLISHED", id: { not: placeId } },
    orderBy: ORDER,
    take: n,
    include: { _count: { select: { scenes: true } } },
  });
  return list.map(({ _count, ...p }) => ({ ...p, sceneCount: _count.scenes }));
}

/** Câu trắc nghiệm cho thử thách (gồm cả đáp án: chỉ dùng phía máy chủ) */
export async function findQuestion(id: string) {
  if (staticMode()) return snapshot.questions.find((q) => q.id === id) ?? null;
  return db.question.findUnique({
    where: { id },
    select: { id: true, text: true, options: true, answerIndex: true, explanation: true, level: true, source: true, placeId: true, type: true },
  });
}
