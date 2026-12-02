import sharp from "sharp";
import { getCurrentUser } from "@/lib/auth";
import { storeFile } from "@/lib/storage";
import { slugify } from "@/lib/utils";

// Tải ảnh lên (chỉ quản trị viên): nén lại, tạo ảnh thu nhỏ, lưu vào Blob hoặc public/uploads

export const runtime = "nodejs";

const SIZES = {
  // ảnh 360° giữ tối đa 6144px chiều ngang (đủ nét, tải nhanh)
  panorama: { max: 6144, thumb: { width: 480, height: 240 }, quality: 82 },
  photo: { max: 1600, thumb: { width: 480, height: 320 }, quality: 82 },
} as const;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return Response.json({ error: "Chỉ quản trị viên được tải ảnh lên." }, { status: 403 });

  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return Response.json({ error: "Tệp quá lớn hoặc bị lỗi khi gửi." }, { status: 400 });
  }
  const file = fd.get("file");
  const kind = fd.get("kind") === "panorama" ? "panorama" : "photo";
  const folder = slugify(String(fd.get("folder") ?? "")) || "chung";
  if (!(file instanceof File) || !file.size) return Response.json({ error: "Chưa chọn tệp ảnh." }, { status: 400 });
  if (!/^image\/(jpeg|png|webp|avif|heic|heif)$/.test(file.type)) return Response.json({ error: "Chỉ nhận ảnh JPG, PNG, WebP." }, { status: 400 });
  if (file.size > 25 * 1024 * 1024) return Response.json({ error: "Ảnh lớn hơn 25 MB." }, { status: 400 });

  const cfg = SIZES[kind];
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const meta = await sharp(input).metadata();
    const main = await sharp(input)
      .rotate()
      .resize({ width: cfg.max, height: kind === "photo" ? cfg.max : undefined, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: cfg.quality, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
    const thumb = await sharp(input).rotate().resize({ ...cfg.thumb, fit: "cover" }).jpeg({ quality: 76, mozjpeg: true }).toBuffer();

    const base = `${folder}/${kind}-${Date.now().toString(36)}-${slugify(file.name.replace(/\.[^.]+$/, "")).slice(0, 40) || "anh"}`;
    const [url, thumbUrl] = await Promise.all([storeFile(`${base}.jpg`, main.data, "image/jpeg"), storeFile(`${base}-thumb.jpg`, thumb, "image/jpeg")]);
    return Response.json({
      url,
      thumbUrl,
      width: main.info.width,
      height: main.info.height,
      originalWidth: meta.width,
      originalHeight: meta.height,
    });
  } catch {
    return Response.json({ error: "Không đọc được ảnh. Hãy thử lưu lại ảnh dạng JPG." }, { status: 400 });
  }
}
