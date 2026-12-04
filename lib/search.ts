import "server-only";
import { db } from "./db";
import { staticMode, staticSearchSources } from "./static-data";
import { terms, termWeight, splitSentences, lower } from "./text";

// Bộ máy tìm kiếm BM25 trên kho tư liệu di sản (chạy trong máy chủ, không cần dịch vụ AI trả phí).

export type Doc = {
  id: string;
  kind: "knowledge" | "place" | "hotspot" | "topic";
  title: string;
  text: string;
  source?: string | null;
  href?: string | null;
  placeId?: string | null;
  placeName?: string | null;
  grade?: number | null;
};

type Index = {
  docs: Doc[];
  tf: Map<string, number>[];
  len: number[];
  df: Map<string, number>;
  avgLen: number;
  builtAt: number;
};

let cache: Index | null = null;
let building: Promise<Index> | null = null;
let generation = 0;
// Quản trị sửa nội dung thì chỉ mục được xoá ngay; TTL chỉ để các máy chủ khác (khi chạy nhiều bản) cập nhật theo
const TTL = 10 * 60 * 1000;

export function invalidateSearchIndex() {
  generation++;
  cache = null;
  building = null;
}

async function loadDocs(): Promise<Doc[]> {
  const [chunks, places, hotspots, topics] = staticMode() ? staticSearchSources() : await Promise.all([
    db.knowledgeChunk.findMany({ include: { place: { select: { slug: true, name: true } } } }),
    db.place.findMany({ where: { status: "PUBLISHED" } }),
    db.hotspot.findMany({
      where: { type: "INFO" },
      include: { scene: { include: { place: { select: { id: true, slug: true, name: true, status: true } } } } },
    }),
    db.topic.findMany(),
  ]);
  const docs: Doc[] = [];
  for (const c of chunks)
    docs.push({
      id: `k:${c.id}`,
      kind: "knowledge",
      title: c.title,
      text: c.text,
      source: c.source ?? (c.grade ? `Tài liệu GDĐP lớp ${c.grade}${c.page ? `, tr. ${c.page}` : ""}` : null),
      href: c.place ? `/kham-pha/${c.place.slug}` : null,
      placeId: c.placeId,
      placeName: c.place?.name,
      grade: c.grade,
    });
  for (const p of places)
    docs.push({
      id: `p:${p.id}`,
      kind: "place",
      title: p.name,
      text: `${p.summary}\n\n${p.description}`,
      source: `Hồ sơ di sản: ${p.name}`,
      href: `/kham-pha/${p.slug}`,
      placeId: p.id,
      placeName: p.name,
    });
  for (const h of hotspots) {
    if (!h.content || h.scene.place.status !== "PUBLISHED") continue;
    docs.push({
      id: `h:${h.id}`,
      kind: "hotspot",
      title: h.title,
      text: h.content,
      source: `${h.scene.place.name} – ${h.scene.title}`,
      href: `/kham-pha/${h.scene.place.slug}?canh=${h.sceneId}`,
      placeId: h.scene.place.id,
      placeName: h.scene.place.name,
    });
  }
  for (const t of topics)
    docs.push({
      id: `t:${t.id}`,
      kind: "topic",
      title: t.title,
      text: `${t.summary}\n${t.keyPoints.map((k) => (/[.!?…]$/.test(k.trim()) ? k.trim() : `${k.trim()}.`)).join(" ")}`,
      source: `Tài liệu GDĐP ${t.code.startsWith("kt") ? "Kon Tum" : "Quảng Ngãi"} lớp ${t.grade}${t.pages ? `, tr. ${t.pages}` : ""}`,
      grade: t.grade,
    });
  return docs;
}

/** Dựng chỉ mục đúng một lần dù nhiều học sinh hỏi cùng lúc */
function rebuild(): Promise<Index> {
  if (building) return building;
  const gen = generation;
  const job = buildIndex()
    .then((idx) => {
      if (gen === generation) cache = idx; // bỏ kết quả nếu nội dung vừa được sửa trong lúc dựng
      return idx;
    })
    .finally(() => {
      if (building === job) building = null;
    });
  building = job;
  return job;
}

async function getIndex(): Promise<Index> {
  if (cache) {
    // hết hạn: vẫn trả lời bằng chỉ mục hiện có, làm mới ngầm
    if (Date.now() - cache.builtAt >= TTL) rebuild().catch(() => {});
    return cache;
  }
  return rebuild();
}

async function buildIndex(): Promise<Index> {
  const docs = await loadDocs();
  const tf: Map<string, number>[] = [];
  const len: number[] = [];
  const df = new Map<string, number>();
  for (const d of docs) {
    const m = new Map<string, number>();
    const ts = [...terms(d.title), ...terms(d.title), ...terms(d.text)];
    for (const t of ts) m.set(t, (m.get(t) ?? 0) + 1);
    tf.push(m);
    len.push(ts.length);
    for (const t of m.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  }
  const avgLen = len.reduce((a, b) => a + b, 0) / Math.max(1, len.length);
  return { docs, tf, len, df, avgLen, builtAt: Date.now() };
}

function idf(ix: Index, t: string) {
  const n = ix.df.get(t) ?? 0;
  return Math.log(1 + (ix.docs.length - n + 0.5) / (n + 0.5));
}

export async function search(
  query: string,
  opts: { limit?: number; placeId?: string | null; kinds?: Doc["kind"][] } = {},
) {
  const ix = await getIndex();
  const q = [...new Set(terms(query))];
  if (!q.length) return [];
  const k1 = 1.2;
  const b = 0.75;
  const scored: { doc: Doc; score: number }[] = [];
  ix.docs.forEach((doc, i) => {
    if (opts.kinds && !opts.kinds.includes(doc.kind)) return;
    let s = 0;
    for (const t of q) {
      const f = ix.tf[i].get(t);
      if (!f) continue;
      s += termWeight(t) * idf(ix, t) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * ix.len[i]) / ix.avgLen)));
    }
    if (s > 0) {
      if (opts.placeId && doc.placeId === opts.placeId) s *= 1.3;
      scored.push({ doc, score: s });
    }
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, opts.limit ?? 6);
}

/** Câu phù hợp nhất với truy vấn trong một đoạn văn */
export async function bestSentences(query: string, text: string, max = 2) {
  const ix = await getIndex();
  const q = new Set(terms(query));
  const sents = splitSentences(text);
  const scored = sents.map((s, i) => {
    let sc = 0;
    for (const t of new Set(terms(s))) if (q.has(t)) sc += termWeight(t) * idf(ix, t);
    return { s, i, sc };
  });
  return scored
    .filter((x) => x.sc > 0)
    .sort((a, b) => b.sc - a.sc)
    .slice(0, max)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s);
}

export function sameText(a: string, b: string) {
  return lower(a) === lower(b);
}
