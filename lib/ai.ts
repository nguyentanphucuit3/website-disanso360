import "server-only";
import { search, bestSentences, type Doc } from "./search";
import { coverage, maskPhrase, normalize, splitSentences, terms } from "./text";

// Trợ lý Di sản AI: tra cứu kho tư liệu (mặc định, miễn phí) + tuỳ chọn Gemini gói miễn phí.

export type AiSource = { title: string; source?: string | null; href?: string | null };
export type AiReply = {
  answer: string;
  sources: AiSource[];
  suggestions: string[];
  mode: "local" | "gemini" | "chitchat" | "notfound";
};

const GREET = /^(xin chao|chao|hello|hi|alo|chao ban|chao ai)\b/;
const THANKS = /\b(cam on|thank)/;
const WHO = /(ban la ai|em la ai|ai tao ra|ban ten (la )?gi|gioi thieu ve ban)/;

const STARTERS = [
  "Văn hoá Sa Huỳnh nổi tiếng với hình thức mai táng nào?",
  "Thủ tướng Phạm Văn Đồng quê ở đâu?",
  "Bảo tàng Tổng hợp tỉnh Quảng Ngãi trưng bày những gì?",
  "Khởi nghĩa Ba Tơ diễn ra năm nào?",
];

function chitchat(q: string): AiReply | null {
  const n = normalize(q);
  if (WHO.test(n))
    return {
      mode: "chitchat",
      answer:
        "Mình là Trợ lý Di sản AI của website EduHeritage AI 360°. Mình tìm câu trả lời trong kho tư liệu di sản và tài liệu Giáo dục địa phương lớp 6–9 của tỉnh Quảng Ngãi và tỉnh Kon Tum (cũ), rồi ghi rõ nguồn để em kiểm tra lại nhé!",
      sources: [],
      suggestions: STARTERS.slice(0, 3),
    };
  if (GREET.test(n) && n.split(" ").length <= 5)
    return {
      mode: "chitchat",
      answer:
        "Xin chào em! Mình là Trợ lý Di sản AI. Em muốn tìm hiểu về di tích, danh thắng, nhân vật lịch sử hay địa lí Quảng Ngãi, Kon Tum? Hãy đặt câu hỏi cho mình nhé.",
      sources: [],
      suggestions: STARTERS.slice(0, 3),
    };
  if (THANKS.test(n) && n.split(" ").length <= 6)
    return {
      mode: "chitchat",
      answer: "Không có gì đâu em! Chúc em học tốt và khám phá thêm nhiều di sản quê hương nhé.",
      sources: [],
      suggestions: STARTERS.slice(1, 3),
    };
  return null;
}

function sourcesOf(docs: Doc[]): AiSource[] {
  const seen = new Set<string>();
  const out: AiSource[] = [];
  for (const d of docs) {
    const key = `${d.title}|${d.source}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ title: d.title, source: d.source, href: d.href });
  }
  return out.slice(0, 3);
}

function suggestionsOf(docs: Doc[], query: string): string[] {
  const qn = normalize(query);
  const out: string[] = [];
  for (const d of docs) {
    const t = d.placeName && d.kind !== "place" ? d.placeName : d.title;
    const s = `Tìm hiểu thêm về ${t}`;
    if (!out.includes(s) && !qn.includes(normalize(t))) out.push(s);
  }
  return out.slice(0, 3);
}

async function askGemini(question: string, docs: Doc[]): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const context = docs
    .slice(0, 5)
    .map((d, i) => `[${i + 1}] ${d.title} (${d.source ?? "kho tư liệu"})\n${d.text.slice(0, 1500)}`)
    .join("\n\n");
  const system =
    "Bạn là Trợ lý Di sản AI cho học sinh THCS tỉnh Quảng Ngãi. Chỉ trả lời dựa trên TƯ LIỆU được cung cấp. " +
    "Trả lời bằng tiếng Việt, ngắn gọn (2–5 câu), thân thiện, xưng 'mình' và gọi 'em'. " +
    "Nếu tư liệu không có thông tin, nói rõ là kho tư liệu chưa có và gợi ý em hỏi thầy cô. Không bịa số liệu.";
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: `TƯ LIỆU:\n${context}\n\nCÂU HỎI CỦA HỌC SINH: ${question}` }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 600 },
      }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const text: string | undefined = data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join("");
    return text?.trim() || null;
  } catch {
    return null;
  }
}

/** Câu trích từ tư liệu có thể là mảnh sau dấu ";" — viết hoa đầu câu, kết thúc bằng dấu chấm */
function tidySentence(s: string) {
  const t = s.trim().replace(/[\s;,:]+$/, "").replace(/\.{2,}$/, ".");
  const end = /[.!?…]$/.test(t) ? t : `${t}.`;
  return end.charAt(0).toLocaleUpperCase("vi") + end.slice(1);
}

export async function answerQuestion(question: string, opts: { placeId?: string | null } = {}): Promise<AiReply> {
  const q = question.trim().slice(0, 500);
  const small = chitchat(q);
  if (small) return small;

  const results = await search(q, { limit: 6, placeId: opts.placeId });
  const top = results.filter((r) => r.score >= results[0]?.score * 0.35);
  if (!results.length || results[0].score < 1.5) {
    return {
      mode: "notfound",
      answer:
        "Mình chưa tìm thấy thông tin này trong kho tư liệu di sản. Em thử hỏi cách khác (ví dụ thêm tên địa điểm, nhân vật), hoặc hỏi thầy cô để được giải đáp thêm nhé.",
      sources: [],
      suggestions: STARTERS.slice(0, 3),
    };
  }
  const docs = top.map((r) => r.doc);

  const gemini = await askGemini(q, docs);
  if (gemini) return { mode: "gemini", answer: gemini, sources: sourcesOf(docs), suggestions: suggestionsOf(docs.slice(1), q) };

  // Ghép câu trả lời từ những câu liên quan nhất của 1–2 tư liệu đứng đầu
  // Hai tư liệu thường nêu cùng một ý: bỏ câu gần trùng, giữ câu đầy đủ hơn
  const parts: string[] = [];
  const add = (raw: string) => {
    const s = tidySentence(raw);
    if (parts.some((p) => coverage(s, p) >= 0.75)) return;
    const covered = parts.findIndex((p) => coverage(p, s) >= 0.75);
    if (covered >= 0) parts[covered] = s;
    else parts.push(s);
  };
  for (const d of docs.slice(0, 2)) {
    const sents = await bestSentences(q, d.text, parts.length ? 1 : 2);
    sents.forEach(add);
  }
  if (!parts.length) splitSentences(docs[0].text).slice(0, 2).forEach(add);
  const lead = docs[0].kind === "place" || docs[0].kind === "hotspot" ? `Về **${docs[0].title}**: ` : "";
  return {
    mode: "local",
    answer: lead + parts.join(" "),
    sources: sourcesOf(docs),
    suggestions: suggestionsOf(docs.slice(1), q),
  };
}

// ───────── Gợi ý khi làm bài ─────────

export type HintLevel = "CO_BAN" | "CUNG_CO" | "NANG_CAO";

export async function hintFor(
  q: { text: string; options: string[]; answerIndex: number | null; explanation: string | null; source: string | null; placeId: string | null },
  level: HintLevel,
) {
  const correct = q.answerIndex !== null ? q.options[q.answerIndex] : "";
  const results = await search(`${q.text} ${correct}`, { limit: 3, placeId: q.placeId });
  let sentence = "";
  for (const r of results) {
    const sents = await bestSentences(`${q.text} ${correct}`, r.doc.text, 1);
    if (sents[0]) {
      sentence = sents[0];
      break;
    }
  }
  if (!sentence && q.explanation) sentence = q.explanation;
  const masked = sentence && correct ? maskPhrase(sentence, correct) : sentence;
  const where = q.source ? ` (xem lại ${q.source})` : "";

  if (level === "NANG_CAO" || !masked) {
    return { hint: `Hãy nhớ lại nội dung bài học có liên quan${where}. Đọc kĩ từ khoá trong câu hỏi trước khi chọn nhé!` };
  }
  let hint = `Gợi ý từ tư liệu: “${masked}”${where}`;
  if (level === "CO_BAN" && q.answerIndex !== null) {
    const wrong = q.options.map((o, i) => ({ o, i })).filter((x) => x.i !== q.answerIndex);
    const drop = wrong[Math.floor(Math.random() * wrong.length)];
    if (drop) hint += `\nMẹo: đáp án KHÔNG phải là “${drop.o}”.`;
  }
  return { hint };
}

/** Giải thích khi học sinh chọn sai */
export async function explainWrong(
  q: { text: string; options: string[]; answerIndex: number | null; explanation: string | null; placeId: string | null },
  chosen: number,
) {
  const correct = q.answerIndex !== null ? q.options[q.answerIndex] : "";
  let evidence = "";
  const results = await search(`${q.text} ${correct}`, { limit: 2, placeId: q.placeId });
  for (const r of results) {
    const s = await bestSentences(`${q.text} ${correct}`, r.doc.text, 1);
    if (s[0] && normalize(s[0]).includes(normalize(correct).split(" ")[0] ?? "")) {
      evidence = s[0];
      break;
    }
  }
  const chosenText = q.options[chosen] ?? "";
  const lines = [`Em đã chọn “${chosenText}”, nhưng đáp án đúng là “${correct}”.`];
  if (q.explanation) lines.push(q.explanation);
  else if (evidence) lines.push(`Theo tư liệu: “${evidence}”`);
  return lines.join(" ");
}

// ───────── Gợi ý chấm tự luận cho giáo viên ─────────

export function suggestEssayGrade(rubric: string | null, answer: string, maxPoints: number) {
  const text = answer.trim();
  if (!text) return { score: 0, comment: "Em chưa trả lời câu hỏi này." };
  if (!rubric) {
    const words = text.split(/\s+/).length;
    const score = Math.min(maxPoints, Math.round((words >= 40 ? 0.7 : words >= 15 ? 0.5 : 0.25) * maxPoints * 2) / 2);
    return { score, comment: "Chưa có đáp án gợi ý để đối chiếu — thầy cô vui lòng đọc và chấm trực tiếp." };
  }
  const ideas = rubric
    .split(/[\n;•]|(?<=\.)\s+|\s-\s|\+/)
    .map((s) => s.trim().replace(/^[-–\d.)\s]+/, ""))
    .filter((s) => terms(s).filter((t) => t.startsWith("~") && !t.includes("_")).length >= 2);
  if (!ideas.length) return { score: Math.round(coverage(rubric, text) * maxPoints * 2) / 2, comment: "" };
  const got: string[] = [];
  const miss: string[] = [];
  for (const idea of ideas) (coverage(idea, text) >= 0.5 ? got : miss).push(idea);
  const ratio = got.length / ideas.length;
  const score = Math.round(ratio * maxPoints * 2) / 2;
  const short = (s: string) => {
    const t = s.replace(/[\s.;:,…]+$/, "");
    return t.length > 90 ? `${t.slice(0, 87).trimEnd()}…` : t;
  };
  const list = (xs: string[]) => {
    const s = xs.map(short).join("; ");
    return s.endsWith("…") ? s : `${s}.`;
  };
  const comment = [
    got.length ? `Em đã nêu được: ${list(got)}` : "Bài làm chưa nêu được ý chính theo đáp án.",
    miss.length ? `Cần bổ sung: ${list(miss)}` : "Bài làm đầy đủ các ý, rất tốt!",
  ].join(" ");
  return { score, comment };
}

// ───────── Phân nhóm phản hồi ─────────

const FEEDBACK_GROUPS: [string, string[]][] = [
  ["Ảnh 360° và tham quan", ["360", "anh", "hinh", "tham quan", "xoay", "canh", "hien vat", "phong"]],
  ["Trợ lý AI", ["ai", "tro ly", "tra loi", "hoi dap", "goi y", "chatbot", "robot"]],
  ["Câu hỏi, bài tập", ["cau hoi", "bai tap", "kiem tra", "dap an", "diem", "de", "kho", "de qua"]],
  ["Giao diện, dễ dùng", ["giao dien", "mau", "chu", "nut", "dep", "kho dung", "de dung", "dien thoai"]],
  ["Tốc độ, lỗi kĩ thuật", ["loi", "cham", "lag", "tai", "khong vao", "dang nhap", "treo", "giat"]],
  ["Âm thanh, thuyết minh", ["am thanh", "giong", "thuyet minh", "doc", "nghe", "video"]],
  ["Nội dung, kiến thức", ["noi dung", "kien thuc", "lich su", "dia li", "dia ly", "them dia diem", "them"]],
];

export function groupFeedback(texts: string[]) {
  const groups = new Map<string, string[]>();
  for (const t of texts) {
    const n = ` ${normalize(t)} `;
    let placed = false;
    for (const [name, keys] of FEEDBACK_GROUPS) {
      if (keys.some((k) => n.includes(` ${k} `) || n.includes(` ${k}`))) {
        groups.set(name, [...(groups.get(name) ?? []), t]);
        placed = true;
        break;
      }
    }
    if (!placed) groups.set("Ý kiến khác", [...(groups.get("Ý kiến khác") ?? []), t]);
  }
  return [...groups.entries()].map(([name, items]) => ({ name, items })).sort((a, b) => b.items.length - a.items.length);
}
