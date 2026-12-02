// Chọn chuỗi kết nối cơ sở dữ liệu (dùng chung cho web và script deploy, không import gì của máy chủ).
//
// - Trên máy hoặc tự đặt tay: DATABASE_URL (web chạy) và DIRECT_URL (tạo bảng).
// - Supabase gắn từ tab Storage của Vercel tự thêm POSTGRES_PRISMA_URL (qua pooler)
//   và POSTGRES_URL_NON_POOLING (pooler chế độ phiên): dùng khi chưa đặt hai biến trên.

type Env = Record<string, string | undefined>;

/** Chuỗi kết nối cho Prisma khi web chạy */
export function runtimeDbUrl(env: Env = process.env): string | undefined {
  const url = env.DATABASE_URL || env.POSTGRES_PRISMA_URL;
  return url ? forPrisma(url) : undefined;
}

/** Đã có chuỗi kết nối cơ sở dữ liệu chưa (chưa có → website chạy bản trưng bày bằng dữ liệu tĩnh) */
export function hasDatabase(env: Env = process.env): boolean {
  return !!runtimeDbUrl(env);
}

/** Chuỗi kết nối trực tiếp cho `prisma migrate` (không qua pooler chế độ giao dịch) */
export function directDbUrl(env: Env = process.env): string | undefined {
  return env.DIRECT_URL || env.POSTGRES_URL_NON_POOLING || runtimeDbUrl(env);
}

/**
 * Pooler chế độ giao dịch của Supabase (cổng 6543) không giữ được prepared statement,
 * nên Prisma cần `pgbouncer=true`. Thêm vào nếu chuỗi tự sinh còn thiếu.
 */
function forPrisma(raw: string): string {
  try {
    const u = new URL(raw);
    if (u.port !== "6543" || u.searchParams.has("pgbouncer")) return raw;
    u.searchParams.set("pgbouncer", "true");
    return u.toString();
  } catch {
    return raw;
  }
}
