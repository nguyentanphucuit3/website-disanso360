// Xử lý tư liệu ảnh gốc (thư mục tu-lieu/) thành ảnh dùng cho web (public/media/).
// Chạy: npm run media            → ảnh 360°, ảnh nhóm tác giả, ảnh chia sẻ
//       npm run media -- --pano [cảnh]  → chỉ ảnh 360° (và ảnh bìa bảo tàng cắt từ ảnh 360°)
//       npm run media -- --photos         → chỉ xử lý ảnh tư liệu đã chọn lọc
//       npm run media -- --stage <thư mục>  → thêm bản xem trước ảnh thường để chọn lọc
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "tu-lieu", "giai-nen", "tu lieu hinh anh khkt");
const OUT = path.join(ROOT, "public", "media");

// [thư mục nguồn, tệp nguồn, slug địa điểm, slug cảnh]
const PANORAMAS = [
  ["bao tang QN", "sanqn1.jpg", "bao-tang-tong-hop-quang-ngai", "san-truoc"],
  ["bao tang QN", "sanqn2.jpg", "bao-tang-tong-hop-quang-ngai", "san-truoc-2"],
  // bản nhóm tác giả đã chỉnh tay (tượng Bác, phù điêu, trần, sàn), cùng góc chụp với "sanh trung tam bt QN.jpg"
  ["bao tang QN", "sanh trung tam bt QN da chinh.png", "bao-tang-tong-hop-quang-ngai", "sanh-trung-tam"],
  ["bao tang QN", "tang 1 bao tang QN.jpg", "bao-tang-tong-hop-quang-ngai", "tang-1"],
  ["bao tang QN", "van hoa Sa Huynh Tang 1 bt QN.jpg", "bao-tang-tong-hop-quang-ngai", "van-hoa-sa-huynh"],
  ["bao tang QN", "tang 1 cac dan toc QN.jpg", "bao-tang-tong-hop-quang-ngai", "cac-dan-toc"],
  ["bao tang QN", "dan toc Kinh bt QN.jpg", "bao-tang-tong-hop-quang-ngai", "dan-toc-kinh"],
  ["bao tang QN", "dan toc Cor bt QN.jpg", "bao-tang-tong-hop-quang-ngai", "dan-toc-cor"],
  ["bao tang QN", "tang 2 p1 bt QN.jpg", "bao-tang-tong-hop-quang-ngai", "tang-2"],
  ["bao tang QN", "chong Phap tang 2 bt QN.jpg", "bao-tang-tong-hop-quang-ngai", "chong-phap"],
  ["bao tang QN", "anh 360 chong Phap QN.jpg", "bao-tang-tong-hop-quang-ngai", "chong-phap-2"],
  ["bao tang QN", "bao tang tang 2 cac phong trao giai phong QN.jpg", "bao-tang-tong-hop-quang-ngai", "phong-trao-giai-phong"],
  ["PVD", "pvd san 360.jpg", "khu-luu-niem-pham-van-dong", "san-1"],
  ["PVD", "pvdsan.jpg", "khu-luu-niem-pham-van-dong", "san-2"],
  ["PVD", "PVDsan2_360.jpg", "khu-luu-niem-pham-van-dong", "san-3"],
  ["PVD", "PVD1_360.jpg", "khu-luu-niem-pham-van-dong", "nha-trung-bay-1"],
  ["PVD", "PVD2_360.jpg", "khu-luu-niem-pham-van-dong", "nha-trung-bay-2"],
  ["PVD", "TUONG NIEM PVD_360.jpg", "khu-luu-niem-pham-van-dong", "nha-tuong-niem"],
  ["NGUYEN NGHIEM", "NN3_san360.jpg", "nguyen-nghiem", "san"],
  ["NGUYEN NGHIEM", "NN1_360.jpg", "nguyen-nghiem", "canh-1"],
  ["NGUYEN NGHIEM", "NN2_360.jpg", "nguyen-nghiem", "canh-2"],
  ["Sa Huynh", "nhavhsh360.jpg", "van-hoa-sa-huynh", "nha-trung-bay"],
  ["Sa Huynh", "vhsahuynh2_360.jpg", "van-hoa-sa-huynh", "nha-trung-bay-2"],
  ["Sa Huynh", "biensahuynh360.jpg", "van-hoa-sa-huynh", "bien-sa-huynh"],
  ["Sa Huynh/Go co", "2aOboREmz5YvyziVuLfFGKgfWIaz9viqIl95vuWu.jpg", "lang-co-go-co", "nha-trung-bay"],
  // ảnh 360° bổ sung cho các địa điểm chưa có cảnh (thư mục "360 bo sung")
  ["360 bo sung", "congtovolyson.jpg", "dao-ly-son", "cong-to-vo"],
  ["360 bo sung", "ditichbato.jpg", "khoi-nghia-ba-to", "tuong-dai"],
  ["360 bo sung", "nuithienan.jpg", "nui-thien-an", "toan-canh"],
  ["360 bo sung", "thanhcoChauSa360.jpg", "thanh-co-chau-sa", "bia-di-tich"],
  ["360 bo sung", "di tich khoi nghia tra bong va mien tay Qn.jpg", "khoi-nghia-tra-bong", "tuong-dai"],
  ["360 bo sung", "bienMyKhe360.jpg", "bai-bien-my-khe", "bai-bien"],
  ["360 bo sung", "tuong dai chien thang Mang Dang.jpg", "mang-den", "tuong-dai-chien-thang"],
  ["360 bo sung", "thacPaSi.jpg", "mang-den", "thac-pa-sy"],
];

// Sửa ảnh 360° bị ghép lỗi bằng một mảng cắt từ ảnh chụp thường (toạ độ theo ảnh gốc).
// Khoá "<slug địa điểm>/<slug cảnh>", giá trị:
//   { from: "<tệp ảnh thường trong SRC>", crop: { left, top, width, height }, scale, at: { left, top },
//     mask?: [[x, y], …] (đường viền trong vùng cắt: chỉ dán phần bên trong) }
// Hiện chưa cảnh nào cần: sảnh trung tâm bảo tàng đã dùng bản chỉnh tay ở bảng PANORAMAS.
const RETOUCH = {};

// Ảnh bìa cắt từ ảnh 360° cho địa điểm chưa có ảnh thường (khai báo `cover` tương ứng trong prisma/data/places.ts)
// Khoá "<slug địa điểm>/<slug cảnh>": tâm khung (cx, cy) và bề rộng w, đều theo tỉ lệ ảnh 360°
const PANO_COVERS = {
  "dao-ly-son/cong-to-vo": { cx: 0.62, cy: 0.47, w: 0.62 },
  "khoi-nghia-ba-to/tuong-dai": { cx: 0.48, cy: 0.38, w: 0.47 },
  "nui-thien-an/toan-canh": { cx: 0.53, cy: 0.5, w: 0.45 },
  "thanh-co-chau-sa/bia-di-tich": { cx: 0.5, cy: 0.48, w: 0.45 },
  "khoi-nghia-tra-bong/tuong-dai": { cx: 0.5, cy: 0.45, w: 0.5 },
  "bai-bien-my-khe/bai-bien": { cx: 0.5, cy: 0.52, w: 0.45 },
  "mang-den/thac-pa-sy": { cx: 0.525, cy: 0.44, w: 0.45 },
};

function ensure(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

/**
 * Lấp các mảng đen do ứng dụng chụp 360° ghép thiếu ảnh (thường ở trần và sàn):
 * tô dần từ mép vào bằng màu trung bình của điểm xung quanh rồi làm mịn.
 * Chỉ xử lí vùng đen tuyệt đối đủ lớn, không đụng tới chi tiết tối thật trong ảnh.
 */
function fillHoles(data, w, h) {
  const N = w * h;
  const black = new Uint8Array(N);
  for (let i = 0, p = 0; i < N; i++, p += 3) if (data[p] < 6 && data[p + 1] < 6 && data[p + 2] < 6) black[i] = 1;

  const hole = new Uint8Array(N);
  const seen = new Uint8Array(N);
  const stack = new Int32Array(N);
  let filled = 0;
  for (let i = 0; i < N; i++) {
    if (!black[i] || seen[i]) continue;
    const comp = [];
    let top = 0;
    stack[top++] = i;
    seen[i] = 1;
    while (top) {
      const j = stack[--top];
      comp.push(j);
      const x = j % w;
      const y = (j - x) / w;
      if (x > 0 && black[j - 1] && !seen[j - 1]) (seen[j - 1] = 1), (stack[top++] = j - 1);
      if (x < w - 1 && black[j + 1] && !seen[j + 1]) (seen[j + 1] = 1), (stack[top++] = j + 1);
      if (y > 0 && black[j - w] && !seen[j - w]) (seen[j - w] = 1), (stack[top++] = j - w);
      if (y < h - 1 && black[j + w] && !seen[j + w]) (seen[j + w] = 1), (stack[top++] = j + w);
    }
    if (comp.length < 400) continue;
    // nới rộng 2 điểm ảnh để xoá cả viền tối quanh mảng đen
    for (const j of comp) {
      const x = j % w;
      const y = (j - x) / w;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h) hole[yy * w + xx] = 1;
        }
    }
    filled += comp.length;
  }
  if (!filled) return 0;

  // Tô từ mép vào trong theo thứ tự khoảng cách
  const dist = new Int32Array(N).fill(-1);
  const queue = new Int32Array(N);
  let head = 0;
  let tail = 0;
  const around = (j, fn) => {
    const x = j % w;
    const y = (j - x) / w;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h) fn(yy * w + xx);
      }
  };
  for (let i = 0; i < N; i++) {
    if (!hole[i]) dist[i] = 0;
  }
  for (let i = 0; i < N; i++) {
    if (!hole[i]) continue;
    let edge = false;
    around(i, (k) => {
      if (!hole[k]) edge = true;
    });
    if (edge) (dist[i] = 1), (queue[tail++] = i);
  }
  while (head < tail) {
    const j = queue[head++];
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    around(j, (k) => {
      if (dist[k] >= 0 && dist[k] < dist[j]) (r += data[k * 3]), (g += data[k * 3 + 1]), (b += data[k * 3 + 2]), n++;
      else if (dist[k] === -1) (dist[k] = dist[j] + 1), (queue[tail++] = k);
    });
    if (n) (data[j * 3] = r / n), (data[j * 3 + 1] = g / n), (data[j * 3 + 2] = b / n);
  }
  // Làm mịn vùng vừa tô để không thấy vệt
  for (let pass = 0; pass < 8; pass++) {
    for (let t = 0; t < tail; t++) {
      const j = queue[t];
      let r = data[j * 3];
      let g = data[j * 3 + 1];
      let b = data[j * 3 + 2];
      let n = 1;
      around(j, (k) => {
        (r += data[k * 3]), (g += data[k * 3 + 1]), (b += data[k * 3 + 2]), n++;
      });
      (data[j * 3] = r / n), (data[j * 3 + 1] = g / n), (data[j * 3 + 2] = b / n);
    }
  }
  return filled;
}

/** Mảng ảnh đã thu nhỏ, chỉnh màu theo ảnh 360° và làm mờ mép để dán đè */
async function retouchPatch(r, pano, w) {
  const pw = Math.round(r.crop.width * r.scale);
  const ph = Math.round(r.crop.height * r.scale);
  const patch = await sharp(path.join(SRC, ...r.from.split("/")))
    .rotate()
    .extract(r.crop)
    .resize(pw, ph)
    .removeAlpha()
    .raw()
    .toBuffer();
  // cân màu: đưa độ sáng trung bình của mảng dán về bằng vùng ảnh 360° bên dưới
  const sum = [0, 0, 0];
  const own = [0, 0, 0];
  for (let y = 0; y < ph; y++)
    for (let x = 0; x < pw; x++) {
      const q = ((r.at.top + y) * w + r.at.left + x) * 3;
      const p = (y * pw + x) * 3;
      for (let c = 0; c < 3; c++) (sum[c] += pano[q + c]), (own[c] += patch[p + c]);
    }
  const gain = sum.map((s, c) => s / Math.max(1, own[c]));
  const feather = Math.max(3, Math.round(Math.min(pw, ph) * 0.06));
  // có đường viền thì dùng làm độ trong suốt (mép mềm 1 điểm ảnh), không thì làm mờ mép hình chữ nhật
  let alpha = null;
  if (r.mask) {
    const pts = r.mask.map(([x, y]) => `${x * r.scale},${y * r.scale}`).join(" ");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}"><polygon points="${pts}" fill="#fff"/></svg>`;
    alpha = await sharp(Buffer.from(svg)).resize(pw, ph).blur(0.7).extractChannel(0).raw().toBuffer();
  }
  const rgba = Buffer.alloc(pw * ph * 4);
  for (let y = 0; y < ph; y++)
    for (let x = 0; x < pw; x++) {
      const p = (y * pw + x) * 3;
      const o = (y * pw + x) * 4;
      const edge = Math.min(x, y, pw - 1 - x, ph - 1 - y);
      for (let c = 0; c < 3; c++) rgba[o + c] = Math.min(255, patch[p + c] * gain[c]);
      rgba[o + 3] = alpha ? alpha[y * pw + x] : Math.round(255 * Math.min(1, edge / feather));
    }
  return sharp(rgba, { raw: { width: pw, height: ph, channels: 4 } }).png().toBuffer();
}

async function panorama([folder, file, place, scene]) {
  const src = path.join(SRC, folder, file);
  const dir = path.join(OUT, "places", place, "pano");
  ensure(dir);
  const { data, info } = await sharp(src).rotate().removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const holes = fillHoles(data, info.width, info.height);
  let img = sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } });
  const fix = RETOUCH[`${place}/${scene}`];
  if (fix) {
    const patch = await retouchPatch(fix, data, info.width);
    img = sharp(await img.composite([{ input: patch, left: fix.at.left, top: fix.at.top }]).png().toBuffer());
  }
  if (holes || fix) console.log(`  ${place}/${scene}: lấp ${holes} điểm ảnh đen${fix ? ", sửa vùng ghép lỗi" : ""}`);
  const meta = { width: info.width, height: info.height };
  await img
    .clone()
    .resize({ width: Math.min(meta.width ?? 4096, 4096), withoutEnlargement: true })
    .jpeg({ quality: 82, progressive: true, mozjpeg: true })
    .toFile(path.join(dir, `${scene}.jpg`));
  await img
    .clone()
    .resize(640, 320, { fit: "cover" })
    .jpeg({ quality: 76, mozjpeg: true })
    .toFile(path.join(dir, `${scene}-thumb.jpg`));
  return { place, scene, width: meta.width, height: meta.height };
}

export async function photo(src, outFile, maxSide = 1600, cropLeft = 0) {
  ensure(path.dirname(outFile));
  let img = sharp(src).rotate();
  if (cropLeft > 0) {
    const { data, info } = await img.toBuffer({ resolveWithObject: true });
    const left = Math.round(info.width * cropLeft);
    img = sharp(data).extract({ left, top: 0, width: info.width - left, height: info.height });
  }
  await img
    .resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 80, progressive: true, mozjpeg: true })
    .toFile(outFile);
}

// Ảnh tư liệu đã chọn lọc (prisma/data/curated-photos.json) → ảnh web + ảnh nhỏ,
// đồng thời ghi prisma/data/photos.json cho bước nạp dữ liệu.
async function curatedPhotos() {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, "prisma", "data", "curated-photos.json"), "utf8"));
  const rows = [];
  for (const c of list) {
    const dir = path.join(OUT, "places", c.place, "photos");
    const src = path.join(SRC, ...c.src.split("/"));
    await photo(src, path.join(dir, `${c.name}.jpg`), 1600, c.cropLeft ?? 0);
    await photo(src, path.join(dir, `${c.name}-thumb.jpg`), 480, c.cropLeft ?? 0);
    rows.push({ file: `/media/places/${c.place}/photos/${c.name}.jpg`, place: c.place, title: c.title, caption: c.caption });
  }
  // Ảnh bìa bảo tàng: cắt vùng giữa ảnh 360° sảnh trung tâm (bản đã sửa tượng Bác).
  // Toạ độ theo tỉ lệ ảnh (vùng 760, 350, 2080 × 1300 trên ảnh rộng 3584) để đổi ảnh khác cỡ vẫn cắt đúng.
  const museum = path.join(OUT, "places", "bao-tang-tong-hop-quang-ngai", "photos");
  ensure(museum);
  const hall = path.join(OUT, "places", "bao-tang-tong-hop-quang-ngai", "pano", "sanh-trung-tam.jpg");
  const { width: hw = 3584 } = await sharp(hall).metadata();
  const k = hw / 3584;
  await sharp(hall)
    .extract({ left: Math.round(760 * k), top: Math.round(350 * k), width: Math.round(2080 * k), height: Math.round(1300 * k) })
    .resize(1280, 800)
    .jpeg({ quality: 80, progressive: true, mozjpeg: true })
    .toFile(path.join(museum, "sanh-trung-tam.jpg"));
  // Ảnh bìa cho địa điểm chỉ có ảnh 360°: cắt khung 16:10 quanh điểm (cx, cy), rộng w (tỉ lệ theo chiều rộng ảnh 360°)
  for (const [key, c] of Object.entries(PANO_COVERS)) {
    const [place, scene] = key.split("/");
    const src = path.join(OUT, "places", place, "pano", `${scene}.jpg`);
    const { width: W = 0, height: H = 0 } = await sharp(src).metadata();
    const cw = Math.round(c.w * W);
    const ch = Math.round((cw * 10) / 16);
    const left = Math.min(Math.max(0, Math.round(c.cx * W - cw / 2)), W - cw);
    const top = Math.min(Math.max(0, Math.round(c.cy * H - ch / 2)), H - ch);
    const dir = path.join(OUT, "places", place, "photos");
    ensure(dir);
    await sharp(src)
      .extract({ left, top, width: cw, height: ch })
      .resize(960, 600)
      .jpeg({ quality: 82, progressive: true, mozjpeg: true })
      .toFile(path.join(dir, `${scene}.jpg`));
  }
  // Ảnh rõ nét của tượng Chủ tịch Hồ Chí Minh, hiện trong bảng thông tin khi bấm vào tượng
  await sharp(path.join(SRC, "bao tang QN", "cac hien vat bao tang tinh QNgai", "2aOboREVu1OWBaGTPnoSfkbvGvkCKrgPC3Jzbog4.jpg"))
    .rotate()
    .extract({ left: 170, top: 340, width: 760, height: 570 })
    .jpeg({ quality: 82, progressive: true, mozjpeg: true })
    .toFile(path.join(museum, "tuong-bac-ho.jpg"));
  fs.writeFileSync(path.join(ROOT, "prisma", "data", "photos.json"), JSON.stringify(rows, null, 2) + "\n");
  console.log("Đã xử lý", rows.length, "ảnh tư liệu.");
}

async function team() {
  const dir = path.join(OUT, "team");
  ensure(dir);
  const base = path.join(ROOT, "tu-lieu");
  await photo(path.join(base, "anh-co-tro-bao-tang.png"), path.join(dir, "nhom-tac-gia.jpg"), 1400);
  await photo(path.join(SRC, "co tro", "vy1.png"), path.join(dir, "giao-vien.jpg"), 800);
  const extra = fs.readdirSync(path.join(SRC, "co tro")).filter((f) => f.endsWith(".jpg")).sort();
  let i = 1;
  for (const f of extra) await photo(path.join(SRC, "co tro", f), path.join(dir, `hoc-sinh-${i++}.jpg`), 1000);
  // Ảnh hoạt động của nhóm (trang Giới thiệu)
  await photo(path.join(SRC, "co tro", "hoat dong", "ke-chuyen-di-san.png"), path.join(dir, "hoat-dong-ke-chuyen.jpg"), 1400);
  await photo(path.join(SRC, "co tro", "hoat dong", "phong-may.png"), path.join(dir, "hoat-dong-phong-may.jpg"), 1400);
  // Logo Trường THCS Phổ Phong (góc trên bên trái): cắt theo vòng tròn ngoài, bỏ nền trắng
  const logoSrc = path.join(SRC, "co tro", "logo-truong-pho-phong.webp");
  const cx = 519.5, cy = 521.5, r = 484; // tâm và bán kính vòng ngoài trên ảnh gốc 1029×1024
  const size = 256;
  const mask = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 0.5}" fill="#fff"/></svg>`);
  await sharp(logoSrc)
    .extract({ left: Math.round(cx - r), top: Math.round(cy - r), width: 2 * r, height: 2 * r })
    .resize(size, size)
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, "logo-truong.png"));
}

// Ảnh chia sẻ mạng xã hội: JPG 1200×630 (Zalo không đọc WebP), cùng kiểu ảnh lớn đầu trang chủ
async function ogImage() {
  const font = "Segoe UI, Arial, sans-serif";
  const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0f5fd6"/><stop offset=".45" stop-color="#2584f2"/><stop offset=".75" stop-color="#4aa3ff"/><stop offset="1" stop-color="#8ec9ff"/>
    </linearGradient>
    <radialGradient id="hl" cx="0.8" cy="0.42" r="0.4"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4ad"/><stop offset=".5" stop-color="#ffd640"/><stop offset="1" stop-color="#f5b000"/></linearGradient>
    <linearGradient id="wave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".75"/></linearGradient>
    <linearGradient id="pl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6b8"/><stop offset=".45" stop-color="#ffd84a"/><stop offset="1" stop-color="#f3b30c"/></linearGradient>
    <linearGradient id="pr" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeb8f"/><stop offset=".5" stop-color="#ffcd2b"/><stop offset="1" stop-color="#eea708"/></linearGradient>
    <radialGradient id="gs" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff8c4"/><stop offset=".5" stop-color="#ffd23a"/><stop offset="1" stop-color="#d99a00"/></radialGradient>
    <radialGradient id="ws" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#b9d6ff"/></radialGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity=".15"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <clipPath id="front"><rect x="0" y="92" width="200" height="80"/></clipPath>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#hl)"/>
  <g transform="translate(0 455) scale(.8334 .9)">
    <path d="M0 150C240 95 480 92 720 128S1200 196 1440 118V200H0Z" fill="url(#wave)"/>
    <g fill="none" stroke="#fff">
      <path d="M0 118C260 58 520 66 760 116S1200 172 1440 86" stroke-opacity=".7" stroke-width="2.5"/>
      <path d="M0 160C300 108 560 116 800 146S1220 184 1440 138" stroke-opacity=".45" stroke-width="2"/>
    </g>
  </g>
  <g transform="translate(790 120) scale(1.95) translate(0 -14)">
    <circle cx="100" cy="90" r="76" fill="url(#halo)"/>
    <circle cx="100" cy="90" r="66" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>
    <ellipse cx="100" cy="92" rx="90" ry="30" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.5" transform="rotate(-20 100 92)"/>
    <path d="M100 56C84 46 62 40 40 42V130C62 128 84 134 100 146Z" fill="#d99a00"/>
    <path d="M100 56C116 46 138 40 160 42V130C138 128 116 134 100 146Z" fill="#c98a00"/>
    <path d="M100 50C85 40 65 34 46 36V122C65 120 85 126 100 136Z" fill="url(#pl)"/>
    <path d="M100 50C115 40 135 34 154 36V122C135 120 115 126 100 136Z" fill="url(#pr)"/>
    <path d="M46 36C65 34 85 40 100 50C115 40 135 34 154 36" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>
    <g stroke="#1f63d6" stroke-width="7" stroke-linecap="round">
      <path d="M58 56 88 64M58 74 88 82M58 92 88 100"/><path d="M112 64 142 56M112 82 142 74M112 100 142 92"/>
    </g>
    <g transform="rotate(-20 100 92)">
      <ellipse cx="100" cy="92" rx="90" ry="30" fill="none" stroke="#fff" stroke-width="2.5" clip-path="url(#front)"/>
      <circle cx="173.7" cy="74.8" r="8" fill="url(#gs)"/><circle cx="15.4" cy="102.3" r="6.5" fill="url(#ws)"/>
    </g>
    <path d="M176 118V140M165 129H187" stroke="#ffd23a" stroke-width="5" stroke-linecap="round"/>
  </g>
  <text x="72" y="128" font-family="${font}" font-size="44" font-weight="800" fill="url(#gold)">EduHeritage AI 360°</text>
  <g font-family="${font}" font-size="60" font-weight="800">
    <text x="74" y="263" fill="#0c3a96" fill-opacity=".45">KHÔNG GIAN HỌC TẬP</text>
    <text x="70" y="259" fill="url(#gold)">KHÔNG GIAN HỌC TẬP</text>
    <text x="74" y="341" fill="#0c3a96" fill-opacity=".45">DI SẢN THÔNG MINH</text>
    <text x="70" y="337" fill="url(#gold)">DI SẢN THÔNG MINH</text>
  </g>
  <text x="72" y="412" font-family="${font}" font-size="29" font-weight="600" fill="#fff">Trải nghiệm không gian 360° – Khám phá lịch sử,</text>
  <text x="72" y="452" font-family="${font}" font-size="29" font-weight="600" fill="#fff">địa lý và văn hóa – Học tập thông minh cùng AI.</text>
</svg>`;
  ensure(path.join(ROOT, "public"));
  await sharp(Buffer.from(svg)).jpeg({ quality: 88, mozjpeg: true }).toFile(path.join(ROOT, "public", "og-image.jpg"));
}

// Bản xem trước ảnh thường để chọn lọc (không đưa vào public)
async function stage(stageDir) {
  const groups = [
    ["bao tang QN/cac hien vat bao tang tinh QNgai", "bao-tang-hien-vat"],
    ["bao tang QN", "bao-tang"],
    ["PVD", "pham-van-dong"],
    ["NGUYEN NGHIEM", "nguyen-nghiem"],
    ["Sa Huynh", "sa-huynh"],
    ["Sa Huynh/Go co", "go-co"],
  ];
  const map = {};
  for (const [folder, key] of groups) {
    const dir = path.join(SRC, folder);
    const files = fs
      .readdirSync(dir)
      .filter((f) => /\.(jpe?g|png)$/i.test(f) && !/360/i.test(f) && !f.includes("(1)"))
      .sort();
    let i = 1;
    for (const f of files) {
      const meta = await sharp(path.join(dir, f)).metadata();
      if (meta.width && meta.height && Math.abs(meta.width / meta.height - 2) < 0.05) continue; // bỏ ảnh 360°
      const id = `${key}-${String(i++).padStart(3, "0")}`;
      await photo(path.join(dir, f), path.join(stageDir, `${id}.jpg`), 900);
      map[id] = path.join(folder, f);
    }
  }
  fs.writeFileSync(path.join(stageDir, "map.json"), JSON.stringify(map, null, 2));
  console.log("Đã tạo", Object.keys(map).length, "ảnh xem trước tại", stageDir);
}

const args = process.argv.slice(2);
const stageIdx = args.indexOf("--stage");
if (stageIdx >= 0) {
  await stage(args[stageIdx + 1]);
} else if (args.includes("--og")) {
  await ogImage();
} else if (args.includes("--photos")) {
  await curatedPhotos();
} else if (args.includes("--pano")) {
  // --pano <slug cảnh>: chỉ làm lại một cảnh (để thử chỉnh sửa), không ghi lại panoramas.json
  const only = args[args.indexOf("--pano") + 1];
  const results = [];
  for (const p of PANORAMAS) if (!only || p[3] === only) results.push(await panorama(p));
  if (!only) fs.writeFileSync(path.join(ROOT, "prisma", "panoramas.json"), JSON.stringify(results, null, 2));
  await curatedPhotos();
  console.log("Đã xử lý", results.length, "ảnh 360°.");
} else {
  const results = [];
  for (const p of PANORAMAS) results.push(await panorama(p));
  await curatedPhotos();
  await team();
  await ogImage();
  fs.writeFileSync(path.join(ROOT, "prisma", "panoramas.json"), JSON.stringify(results, null, 2));
  console.log("Đã xử lý", results.length, "ảnh 360° và ảnh nhóm tác giả.");
}
