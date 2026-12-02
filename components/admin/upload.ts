// Tải ảnh lên /api/upload. Ảnh quá nặng được thu nhỏ ngay trên trình duyệt trước
// (máy chủ Vercel chỉ nhận yêu cầu dưới ~4,5 MB).

export type Uploaded = { url: string; thumbUrl: string; width: number; height: number };

const LIMIT = 4 * 1024 * 1024;

async function shrink(file: File, maxWidth: number): Promise<Blob> {
  if (file.size <= LIMIT) return file;
  const bmp = await createImageBitmap(file);
  let width = Math.min(maxWidth, bmp.width);
  let quality = 0.88;
  for (let i = 0; i < 6; i++) {
    const height = Math.round((bmp.height * width) / bmp.width);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (blob && blob.size <= LIMIT) return blob;
    quality = Math.max(0.6, quality - 0.08);
    width = Math.round(width * 0.85);
  }
  throw new Error("Ảnh quá nặng, hãy giảm kích thước ảnh rồi thử lại.");
}

export async function uploadImage(file: File, kind: "panorama" | "photo", folder: string): Promise<Uploaded> {
  const body = await shrink(file, kind === "panorama" ? 6144 : 2400);
  const fd = new FormData();
  fd.set("file", body instanceof File ? body : new File([body], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }));
  fd.set("kind", kind);
  fd.set("folder", folder);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const json = (await res.json().catch(() => ({}))) as Partial<Uploaded> & { error?: string };
  if (!res.ok || !json.url) throw new Error(json.error ?? "Tải ảnh lên thất bại.");
  return json as Uploaded;
}
