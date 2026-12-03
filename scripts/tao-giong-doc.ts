// Tạo sẵn file MP3 thuyết minh tiếng Việt bằng Piper (phần mềm đọc mã nguồn mở, chạy trên máy, miễn phí).
// Nhờ vậy học sinh nghe được giọng tiếng Việt trên mọi máy, kể cả máy không có giọng đọc tiếng Việt (Chrome trên Windows).
//
// Cài Piper một lần vào thư mục .piper/ (không đưa lên git):
//   1. Tải https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_windows_amd64.zip
//      rồi giải nén vào .piper/ (sẽ có .piper/piper/piper.exe)
//   2. Tải vi_VN-vais1000-medium.onnx và vi_VN-vais1000-medium.onnx.json bản v1.0.0 vào .piper/:
//      https://huggingface.co/rhasspy/piper-voices/tree/v1.0.0/vi/vi_VN/vais1000/medium
//      (bản mới hơn trên nhánh main cần Piper đời mới, không chạy với piper.exe ở trên)
//
// Chạy:  npm run giong-doc               tạo file cho đoạn mới hoặc đã sửa, xoá file không còn dùng
//        npm run giong-doc -- --lam-lai  tạo lại toàn bộ (khi đổi cách đọc trong hàm docChoMay)
//        npm run giong-doc -- --thu "Thế kỷ XVI, năm 1930–1931"  xem máy sẽ đọc câu đó thế nào
//
// Nội dung lấy từ lib/static-data/snapshot.json và lời của bạn Na (lib/mascot.ts).
// Vừa sửa nội dung trong khu quản trị thì chạy `npm run data:static` trước.
// Đoạn nào quản trị đã tải file âm thanh riêng lên thì bỏ qua.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { hotspotSpeech, placeSpeech, speechKey, speechText } from "../lib/giong-doc";
import { MASCOT_LINES } from "../lib/mascot";

const ROOT = process.cwd();
const PIPER_DIR = path.resolve(process.env.PIPER_DIR ?? path.join(ROOT, ".piper"));
const PIPER = path.join(PIPER_DIR, "piper", process.platform === "win32" ? "piper.exe" : "piper");
const VOICE = path.join(PIPER_DIR, "vi_VN-vais1000-medium.onnx");
const OUT_DIR = path.join(ROOT, "public", "media", "giong-doc");
const MANIFEST = path.join(ROOT, "lib", "static-data", "giong-doc.json");
const SNAPSHOT = path.join(ROOT, "lib", "static-data", "snapshot.json");
const REDO = process.argv.includes("--lam-lai");
const KBPS = 40;

// ---------- Đọc số và chữ viết tắt thành chữ (chỉ cho giọng đọc, không đổi nội dung hiển thị) ----------

const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];

/** 0–999. `full`: đứng sau hàng nghìn/triệu nên phải đọc đủ "không trăm", "linh" */
function readHundreds(n: number, full: boolean) {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const u = n % 10;
  const out: string[] = [];
  if (h || full) out.push(`${DIGITS[h]} trăm`);
  if (t === 0) {
    if (u) out.push(h || full ? `linh ${DIGITS[u]}` : DIGITS[u]);
  } else if (t === 1) {
    out.push(u === 5 ? "mười lăm" : u ? `mười ${DIGITS[u]}` : "mười");
  } else {
    const tail = u === 1 ? " mốt" : u === 4 ? " tư" : u === 5 ? " lăm" : u ? ` ${DIGITS[u]}` : "";
    out.push(`${DIGITS[t]} mươi${tail}`);
  }
  return out.join(" ");
}

function readNumber(n: number) {
  if (!Number.isSafeInteger(n) || n >= 1e9) return String(n);
  if (n === 0) return "không";
  const millions = Math.floor(n / 1e6);
  const thousands = Math.floor((n % 1e6) / 1e3);
  const rest = n % 1e3;
  const out: string[] = [];
  if (millions) out.push(`${readHundreds(millions, false)} triệu`);
  if (thousands) out.push(`${readHundreds(thousands, millions > 0)} nghìn`);
  if (rest) out.push(readHundreds(rest, millions > 0 || thousands > 0));
  return out.join(" ");
}

function roman(s: string) {
  const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const a = v[s[i]];
    const b = v[s[i + 1]] ?? 0;
    n += a < b ? -a : a;
  }
  return n;
}

const NOT_WORD_BEFORE = "(?<![\\p{L}\\p{N}])";
const NOT_WORD_AFTER = "(?![\\p{L}\\p{N}])";

/** Viết lại văn bản cho giọng đọc máy: số, ngày tháng, số La Mã, chữ viết tắt, dấu câu */
function docChoMay(input: string) {
  let t = input.replace(/\*\*/g, "").normalize("NFC");

  t = t.replace(/EduHeritage/g, "Ê đu hé ri tịch");
  t = t.replace(new RegExp(`${NOT_WORD_BEFORE}AI${NOT_WORD_AFTER}`, "gu"), "Ây Ai");

  // Số La Mã: "thế kỷ XVI" → "thế kỷ 16"
  t = t.replace(/([Tt]hế k[ỷỉ])\s+([IVXLC]+)(?![\p{L}\p{N}])/gu, (_, a: string, r: string) => `${a} ${roman(r)}`);
  t = t.replace(new RegExp(`${NOT_WORD_BEFORE}[IVX]{2,}${NOT_WORD_AFTER}`, "gu"), (r) => String(roman(r)));

  // Ngày tháng: 23-8-1945, 24/11/2026, tháng 12/1944, ngày 18/11
  t = t.replace(/(?<!\d)(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?!\d)/g, "$1 tháng $2 năm $3");
  t = t.replace(/(tháng)\s+(\d{1,2})\/(\d{4})(?!\d)/gi, "$1 $2 năm $3");
  t = t.replace(/(ngày)\s+(\d{1,2})[/-](\d{1,2})(?![\d/-])/gi, "$1 $2 tháng $3");

  // 3.000 → 3000; 2,5 → 2 phẩy 5; 1930–1931 → 1930 đến 1931
  t = t.replace(/(?<![\d.])\d{1,3}(?:\.\d{3})+(?!\d)/g, (m) => m.replace(/\./g, ""));
  t = t.replace(/(\d),(\d)/g, "$1 phẩy $2");
  t = t.replace(/(\d)\s*[–—-]\s*(\d)/g, "$1 đến $2");
  t = t.replace(/(\d)\s*°/g, "$1 độ").replace(/°/g, " độ");
  t = t.replace(/(\d)\s*%/g, "$1 phần trăm");
  t = t.replace(/(tháng)\s+0?4(?!\d)/gi, "$1 tư");
  t = t.replace(/\d+/g, (m) => readNumber(Number(m)));

  // Dấu câu: gạch dài giữa hai vế và ngoặc đơn thành chỗ ngắt, bỏ ngoặc kép, xuống dòng thành hết câu
  t = t.replace(/\s+[–—]\s+/g, ", ");
  t = t.replace(/[()]/g, ", ");
  t = t.replace(/[“”"‘’«»]/g, "");
  t = t.replace(/([.!?…:;])\s*\n+\s*/g, "$1 ").replace(/\s*\n+\s*/g, ". ");
  t = t.replace(/\s+/g, " ");
  t = t.replace(/\s+([,.!?;:…])/g, "$1");
  t = t.replace(/,(?:\s*,)+/g, ",");
  t = t.replace(/,\s*([.!?;:])/g, "$1");
  t = t.replace(/([.!?])\s*\./g, "$1");
  return t.replace(/^[\s,.]+/, "").trim();
}

// ---------- Piper → WAV → MP3 ----------

function checkPiper() {
  const missing = [PIPER, VOICE, `${VOICE}.json`].filter((f) => !fs.existsSync(f));
  if (!missing.length) return;
  console.error(`\n[giọng đọc] Thiếu ${missing.map((f) => path.relative(ROOT, f)).join(", ")}.`);
  console.error("Xem hướng dẫn cài Piper ở đầu tệp scripts/tao-giong-doc.ts.\n");
  process.exit(1);
}

function runPiper(jobs: { text: string; output_file: string }[]) {
  return new Promise<void>((resolve, reject) => {
    const p = spawn(PIPER, ["-m", VOICE, "--json-input", "--sentence_silence", "0.35", "-q"], {
      cwd: os.tmpdir(),
      stdio: ["pipe", "pipe", "inherit"],
    });
    let done = 0;
    p.stdout.on("data", (d: Buffer) => {
      done += d.toString().split(/\r?\n/).filter(Boolean).length;
      if (process.stdout.isTTY) process.stdout.write(`\r[giọng đọc] Đang đọc ${done}/${jobs.length}…`);
    });
    p.on("error", reject);
    p.on("close", (code) => {
      if (process.stdout.isTTY) process.stdout.write("\n");
      if (code === 0) resolve();
      else reject(new Error(`Piper dừng với mã ${code}`));
    });
    p.stdin.end(jobs.map((j) => JSON.stringify(j)).join("\n") + "\n", "utf8");
  });
}

// Gói mã hoá MP3 chỉ có bản ES module, nên nạp bằng import() (tsx chạy script này dạng CommonJS)
type Encoder = typeof import("@breezystack/lamejs").Mp3Encoder;

function wavToMp3(Mp3Encoder: Encoder, wav: Buffer) {
  const rate = wav.readUInt32LE(24);
  let off = 12;
  while (wav.toString("ascii", off, off + 4) !== "data") off += 8 + wav.readUInt32LE(off + 4);
  const len = wav.readUInt32LE(off + 4);
  const pcm = new Int16Array(wav.buffer.slice(wav.byteOffset + off + 8, wav.byteOffset + off + 8 + len));
  const enc = new Mp3Encoder(1, rate, KBPS);
  const parts: Buffer[] = [];
  for (let i = 0; i < pcm.length; i += 1152) {
    const b = enc.encodeBuffer(pcm.subarray(i, i + 1152));
    if (b.length) parts.push(Buffer.from(b));
  }
  const end = enc.flush();
  if (end.length) parts.push(Buffer.from(end));
  return { mp3: Buffer.concat(parts), seconds: pcm.length / rate };
}

// ---------- Chạy ----------

type Snapshot = {
  places: {
    name: string;
    narration: string | null;
    narrationAudio: string | null;
    scenes: { hotspots: { type: string; title: string; content: string | null; audioUrl: string | null }[] }[];
  }[];
};

async function main() {
  const thu = process.argv.indexOf("--thu");
  if (thu > 0) return console.log(docChoMay(process.argv[thu + 1] ?? ""));

  const snap = JSON.parse(fs.readFileSync(SNAPSHOT, "utf8")) as Snapshot;
  const texts = new Map<string, string>();
  const add = (t: string) => {
    if (speechText(t)) texts.set(speechKey(t), t);
  };
  for (const p of snap.places) {
    if (!p.narrationAudio) add(placeSpeech(p.name, p.narration));
    for (const s of p.scenes)
      for (const h of s.hotspots) if (h.type !== "LINK" && !h.audioUrl) add(hotspotSpeech(h.title, h.content));
  }
  for (const l of MASCOT_LINES) add(l.text);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const todo = [...texts].filter(([key]) => REDO || !fs.existsSync(path.join(OUT_DIR, `${key}.mp3`)));
  console.log(`[giọng đọc] ${texts.size} đoạn, cần tạo ${todo.length}.`);

  let seconds = 0;
  if (todo.length) {
    checkPiper();
    const { Mp3Encoder } = await import("@breezystack/lamejs");
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "giong-doc-"));
    try {
      await runPiper(todo.map(([key, t]) => ({ text: docChoMay(t), output_file: path.join(tmp, `${key}.wav`) })));
      for (const [key] of todo) {
        const r = wavToMp3(Mp3Encoder, fs.readFileSync(path.join(tmp, `${key}.wav`)));
        fs.writeFileSync(path.join(OUT_DIR, `${key}.mp3`), r.mp3);
        seconds += r.seconds;
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  let removed = 0;
  for (const f of fs.readdirSync(OUT_DIR)) {
    if (f.endsWith(".mp3") && !texts.has(f.slice(0, -4))) {
      fs.rmSync(path.join(OUT_DIR, f));
      removed++;
    }
  }

  fs.writeFileSync(MANIFEST, JSON.stringify([...texts.keys()].sort(), null, 0) + "\n");
  const bytes = fs.readdirSync(OUT_DIR).reduce((s, f) => s + fs.statSync(path.join(OUT_DIR, f)).size, 0);
  console.log(
    `[giọng đọc] Xong: tạo ${todo.length} file (${Math.round(seconds / 60)} phút), xoá ${removed} file cũ. ` +
      `Tổng ${(bytes / 1048576).toFixed(1)} MB trong public/media/giong-doc.`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
