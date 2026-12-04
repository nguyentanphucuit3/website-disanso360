// Xử lý văn bản tiếng Việt cho tìm kiếm: tách từ, bỏ từ dừng, hỗ trợ gõ không dấu.

export function removeDiacritics(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

/** chữ thường, bỏ dấu câu, GIỮ dấu tiếng Việt */
export function lower(s: string) {
  return s
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** chữ thường, bỏ dấu câu, BỎ dấu tiếng Việt */
export function normalize(s: string) {
  return removeDiacritics(lower(s));
}

export function hasDiacritics(s: string) {
  return removeDiacritics(s) !== s;
}

// Từ dừng có dấu: hư từ, từ hỏi, đại từ xưng hô
const STOP_ACC = new Set(
  (
    "là và của có những các được trong cho với này đó gì nào ai sao bao nhiêu không em thì ở ra một đã " +
    "đến từ tại như cũng về khi nên mà nếu vì để hay hoặc rất sẽ đang còn lại thuộc theo bởi trên dưới " +
    "bạn mình tôi chúng ta ơi à ạ nhé nha vậy thế ư hả hỏi biết giúp kể đâu bao giờ phải chưa nhỉ " +
    "hãy xin cho mấy người nhiều"
  ).split(" "),
);
const STOP_PLAIN = new Set([...STOP_ACC].map((w) => removeDiacritics(w)));

/**
 * Từ khoá để đánh chỉ mục / tìm kiếm.
 * - "xyz": âm tiết có dấu; "~xyz": âm tiết bỏ dấu (khớp khi gõ không dấu)
 * - "a_b": cặp âm tiết liền nhau (từ ghép)
 */
export function terms(s: string): string[] {
  const plainInput = !hasDiacritics(s);
  const toks = lower(s).split(" ").filter(Boolean);
  const isStop = (t: string) => (plainInput ? STOP_PLAIN.has(t) : STOP_ACC.has(t));
  const out: string[] = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const p = removeDiacritics(t);
    if (!isStop(t)) {
      if (!plainInput) out.push(t);
      out.push(`~${p}`);
    }
    if (i + 1 < toks.length && !(isStop(t) && isStop(toks[i + 1]))) {
      const t2 = toks[i + 1];
      if (!plainInput) out.push(`${t}_${t2}`);
      out.push(`~${p}_${removeDiacritics(t2)}`);
    }
  }
  return out;
}

export function termWeight(term: string) {
  const bigram = term.includes("_") ? 1.6 : 1;
  const plain = term.startsWith("~") ? 0.6 : 1;
  return bigram * plain;
}

export function splitSentences(text: string): string[] {
  return text
    .split(/\n+/) // mỗi dòng gạch đầu dòng là một ý riêng
    .flatMap((line) =>
      line
        .replace(/^\s*[•–-]\s*/, "")
        .replace(/\s+/g, " ")
        .split(/(?<=[.!?…;])(?<![\s(]tr\.)\s+/u), // không cắt ở "tr." (số trang)
    )
    .map((s) => s.trim())
    .filter((s) => s.length > 12 && !/^\([^)]*\)$/.test(s)); // bỏ mảnh chỉ là ghi chú nguồn
}

/** Che cụm từ (không phân biệt dấu/hoa thường) bằng "_____" */
export function maskPhrase(text: string, phrase: string) {
  const target = normalize(phrase).split(" ").filter(Boolean);
  if (!target.length) return text;
  const parts = text.split(/(\s+)/);
  const wordPos: number[] = [];
  parts.forEach((w, i) => {
    if (w && !/^\s+$/.test(w)) wordPos.push(i);
  });
  const masked = new Set<number>();
  for (let k = 0; k + target.length <= wordPos.length; k++) {
    let ok = true;
    for (let j = 0; j < target.length; j++) {
      if (normalize(parts[wordPos[k + j]]) !== target[j]) {
        ok = false;
        break;
      }
    }
    if (ok) for (let j = 0; j < target.length; j++) masked.add(wordPos[k + j]);
  }
  if (!masked.size) return text;
  const out: string[] = [];
  let inMask = false;
  parts.forEach((w, i) => {
    if (masked.has(i)) {
      if (!inMask) out.push("_____");
      inMask = true;
    } else if (inMask && /^\s+$/.test(w) && masked.has(i + 1)) {
      // bỏ khoảng trắng nằm giữa phần bị che
    } else {
      out.push(w);
      inMask = false;
    }
  });
  return out.join("");
}

/** Tỉ lệ (0..1) từ khoá của "needle" xuất hiện trong "hay" */
export function coverage(needle: string, hay: string) {
  const n = new Set(terms(needle).filter((t) => t.startsWith("~") && !t.includes("_")));
  if (!n.size) return 0;
  const h = new Set(terms(hay).filter((t) => t.startsWith("~")));
  let hit = 0;
  n.forEach((t) => {
    if (h.has(t)) hit++;
  });
  return hit / n.size;
}
