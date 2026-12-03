// Giọng đọc tiếng Việt tạo sẵn: mỗi đoạn thuyết minh có một file MP3 trong public/media/giong-doc,
// đặt tên theo mã băm của nội dung. Danh sách mã có file nằm trong static-data/giong-doc.json
// (do `npm run giong-doc` tạo). Dùng chung cho trình duyệt và script tạo file.

import recorded from "./static-data/giong-doc.json";

export const NO_VIETNAMESE_VOICE =
  "Máy này chưa có giọng đọc tiếng Việt. Hãy mở web bằng Microsoft Edge hoặc trên điện thoại để nghe.";

const RECORDED = new Set<string>(recorded);

/** Chuẩn hoá trước khi băm: bỏ dấu ** in đậm, gộp khoảng trắng, cùng một kiểu dấu Unicode */
export function speechText(text: string) {
  return text.replace(/\*\*/g, "").replace(/\s+/g, " ").trim().normalize("NFC");
}

/** Mã băm cyrb53 (53 bit) của nội dung, dùng làm tên file */
export function speechKey(text: string) {
  const s = speechText(text);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Đường dẫn file MP3 tạo sẵn cho đoạn văn này, hoặc null nếu chưa có */
export function recordedUrl(text: string) {
  const key = speechKey(text);
  return RECORDED.has(key) ? `/media/giong-doc/${key}.mp3` : null;
}

/** Lời thuyết minh chung của một địa điểm */
export const placeSpeech = (placeName: string, narration: string | null) =>
  narration ?? `Chào mừng các em đến với ${placeName}.`;

/** Lời giới thiệu một điểm tương tác (hiện vật) */
export const hotspotSpeech = (title: string, content: string | null) => `${title}. ${content ?? ""}`;
