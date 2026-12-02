import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";

// Lưu tệp tải lên: Vercel Blob khi có BLOB_READ_WRITE_TOKEN (bản triển khai),
// ngược lại ghi vào public/uploads (chạy trên máy, khi `npm run dev`).

const LOCAL_ROOT = path.join(process.cwd(), "public", "uploads");

export async function storeFile(key: string, body: Buffer, contentType: string) {
  const clean = key.replace(/[^a-z0-9/._-]/gi, "-").replace(/\.\.+/g, ".");
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const r = await put(clean, body, { access: "public", contentType, addRandomSuffix: true });
    return r.url;
  }
  const file = path.join(LOCAL_ROOT, clean);
  if (!file.startsWith(LOCAL_ROOT)) throw new Error("Đường dẫn tệp không hợp lệ");
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, body);
  return `/uploads/${clean}`;
}

/** Xoá tệp đã tải lên (bỏ qua ảnh có sẵn trong /media và mọi lỗi) */
export async function removeFile(url: string | null | undefined) {
  if (!url) return;
  try {
    if (url.includes(".blob.vercel-storage.com")) {
      if (process.env.BLOB_READ_WRITE_TOKEN) await del(url);
      return;
    }
    if (url.startsWith("/uploads/")) {
      const file = path.join(process.cwd(), "public", url);
      if (file.startsWith(LOCAL_ROOT)) await fs.rm(file, { force: true });
    }
  } catch {
    // tệp đã mất hoặc không xoá được: không ảnh hưởng dữ liệu
  }
}
