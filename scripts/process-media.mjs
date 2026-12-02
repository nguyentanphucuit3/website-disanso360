// Xử lý tư liệu ảnh gốc (thư mục tu-lieu/) thành ảnh dùng cho web (public/media/).
// Chạy: npm run media            → ảnh 360°, ảnh nhóm tác giả, ảnh chia sẻ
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
  ["bao tang QN", "sanh trung tam bt QN.jpg", "bao-tang-tong-hop-quang-ngai", "sanh-trung-tam"],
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
];

function ensure(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

async function panorama([folder, file, place, scene]) {
  const src = path.join(SRC, folder, file);
  const dir = path.join(OUT, "places", place, "pano");
  ensure(dir);
  const img = sharp(src).rotate();
  const meta = await img.metadata();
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
  // Ảnh bìa bảo tàng: cắt vùng giữa ảnh 360° sảnh trung tâm
  const museum = path.join(OUT, "places", "bao-tang-tong-hop-quang-ngai", "photos");
  ensure(museum);
  await sharp(path.join(SRC, "bao tang QN", "sanh trung tam bt QN.jpg"))
    .extract({ left: 760, top: 350, width: 2080, height: 1300 })
    .resize(1280, 800)
    .jpeg({ quality: 80, progressive: true, mozjpeg: true })
    .toFile(path.join(museum, "sanh-trung-tam.jpg"));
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
}

// Ảnh chia sẻ mạng xã hội: JPG 1200×630 (Zalo không đọc WebP)
async function ogImage() {
  const bg = await sharp(path.join(SRC, "bao tang QN", "sanh trung tam bt QN.jpg"))
    .extract({ left: 700, top: 500, width: 2200, height: 1155 })
    .resize(1200, 630)
    .modulate({ brightness: 0.75 })
    .toBuffer();
  const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b3d91" stop-opacity="0.15"/><stop offset="1" stop-color="#0b3d91" stop-opacity="0.85"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <text x="70" y="430" font-family="Segoe UI, Arial, sans-serif" font-size="96" font-weight="800" fill="#FFD54A">DI SẢN SỐ 360°</text>
  <text x="74" y="500" font-family="Segoe UI, Arial, sans-serif" font-size="38" font-weight="600" fill="#ffffff">Khám phá di sản – Kết nối tri thức – Học tập cùng AI</text>
  <text x="74" y="560" font-family="Segoe UI, Arial, sans-serif" font-size="30" fill="#dbeafe">Bảo tàng thực tế ảo 360° di sản Quảng Ngãi cho học sinh THCS</text>
</svg>`;
  ensure(path.join(ROOT, "public"));
  await sharp(bg)
    .composite([{ input: Buffer.from(svg) }])
    .jpeg({ quality: 85, mozjpeg: true })
    .toFile(path.join(ROOT, "public", "og-image.jpg"));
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
} else if (args.includes("--photos")) {
  await curatedPhotos();
} else {
  const results = [];
  for (const p of PANORAMAS) results.push(await panorama(p));
  await curatedPhotos();
  await team();
  await ogImage();
  fs.writeFileSync(path.join(ROOT, "prisma", "panoramas.json"), JSON.stringify(results, null, 2));
  console.log("Đã xử lý", results.length, "ảnh 360° và ảnh nhóm tác giả.");
}
