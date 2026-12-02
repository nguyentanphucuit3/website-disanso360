import "server-only";
import type { Hotspot, KnowledgeChunk, Media, Place, Question, Scene, Topic } from "@prisma/client";
import { hasDatabase } from "../db-url";
import raw from "./snapshot.json";

// Bản trưng bày: khi chưa gắn cơ sở dữ liệu, các trang công khai và Trợ lý AI đọc dữ liệu từ snapshot.json
// (xuất bằng `npm run data:static`). Đăng nhập, giao bài, chấm bài, quản trị cần cơ sở dữ liệu nên tạm đóng.

type NoDates<T> = Omit<T, "createdAt" | "updatedAt">;

export type StaticScene = Scene & { hotspots: Hotspot[] };
export type StaticPlace = NoDates<Place> & { scenes: StaticScene[]; media: NoDates<Media>[] };
export type StaticQuestion = Pick<
  Question,
  "id" | "text" | "options" | "answerIndex" | "explanation" | "level" | "source" | "placeId" | "type"
>;

type Snapshot = {
  exportedAt: string;
  schoolName: string | null;
  stats: { sceneCount: number; questionCount: number; knowledgeCount: number };
  places: StaticPlace[];
  questions: StaticQuestion[];
  chunks: (NoDates<KnowledgeChunk> & { place: { slug: string; name: string } | null })[];
  topics: NoDates<Topic>[];
};

export const snapshot = raw as unknown as Snapshot;

/** Chưa có chuỗi kết nối cơ sở dữ liệu → chạy bằng dữ liệu tĩnh */
export function staticMode() {
  return !hasDatabase();
}

export const STATIC_NOTICE = "Website đang chạy bản trưng bày nên chưa mở đăng nhập, giao bài và lưu kết quả.";

/** Dữ liệu cho bộ tìm kiếm của Trợ lý AI, cùng dạng với truy vấn cơ sở dữ liệu */
export function staticSearchSources() {
  const hotspots = snapshot.places.flatMap((p) =>
    p.scenes.flatMap((s) =>
      s.hotspots
        .filter((h) => h.type === "INFO")
        .map((h) => ({ ...h, scene: { ...s, place: { id: p.id, slug: p.slug, name: p.name, status: p.status } } })),
    ),
  );
  return [snapshot.chunks, snapshot.places, hotspots, snapshot.topics] as const;
}
