import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Thư mục dự án là gốc (máy có package-lock.json ở thư mục người dùng làm Next.js đoán sai)
  turbopack: { root: path.join(__dirname) },
  images: {
    // Ảnh không đổi nội dung tại cùng đường dẫn (ảnh tải lên luôn có tên mới), nên giữ bản tối ưu 31 ngày
    // để không vượt 5.000 lượt tối ưu ảnh/tháng của gói Vercel miễn phí
    minimumCacheTTL: 2678400,
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  experimental: {
    serverActions: { bodySizeLimit: "8mb" },
  },
};

export default nextConfig;
