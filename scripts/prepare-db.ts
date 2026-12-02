// Chạy trong bước build trên Vercel (bản production): tạo/cập nhật bảng, và nạp dữ liệu mẫu nếu cơ sở dữ liệu còn trống.
// Trên máy cá nhân thì bỏ qua (cơ sở dữ liệu cục bộ do `npm run db:local` + `npx prisma migrate deploy` lo).

import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";
import { directDbUrl, runtimeDbUrl } from "../lib/db-url";

const log = (msg: string) => console.log(`[csdl] ${msg}`);

function fail(msg: string): never {
  console.error(`\n[csdl] LỖI: ${msg}\n`);
  process.exit(1);
}

function run(cmd: string, env: NodeJS.ProcessEnv) {
  log(`$ ${cmd}`);
  execSync(cmd, { stdio: "inherit", env });
}

async function main() {
  if (process.env.VERCEL !== "1") return log("Không chạy trên Vercel: bỏ qua tạo bảng và nạp dữ liệu.");
  if (process.env.VERCEL_ENV !== "production")
    return log(`Bản ${process.env.VERCEL_ENV ?? "?"}: bỏ qua, chỉ bản production mới được sửa cơ sở dữ liệu.`);

  const url = runtimeDbUrl();
  const direct = directDbUrl();
  if (!url || !direct)
    return log(
      "Chưa gắn cơ sở dữ liệu: website chạy bản trưng bày bằng dữ liệu tĩnh (lib/static-data/snapshot.json). " +
        "Khi cần đăng nhập, giao bài, quản trị: gắn Supabase ở tab Storage rồi Redeploy.",
    );
  const session = process.env.SESSION_SECRET;
  if (!session || session.length < 16) fail("Thiếu SESSION_SECRET (chuỗi ngẫu nhiên, ít nhất 16 kí tự) trong Settings → Environment Variables.");

  const env = { ...process.env, DATABASE_URL: url, DIRECT_URL: direct };
  run("npx prisma migrate deploy", env);

  const db = new PrismaClient({ datasourceUrl: url });
  const users = await db.user.count().finally(() => db.$disconnect());
  if (users > 0) return log(`Đã có ${users} tài khoản: không nạp lại dữ liệu mẫu.`);

  const missing = ["SEED_ADMIN_PASSWORD", "SEED_TEACHER_PASSWORD", "SEED_STUDENT_PASSWORD"].filter((k) => !process.env[k]);
  if (missing.length)
    fail(
      `Cơ sở dữ liệu còn trống nên cần nạp dữ liệu mẫu, nhưng thiếu ${missing.join(", ")}. ` +
        "Đặt mật khẩu cho các tài khoản mẫu trong Settings → Environment Variables rồi Redeploy.",
    );
  log("Cơ sở dữ liệu còn trống: nạp địa điểm, cảnh 360°, câu hỏi và tài khoản mẫu (mất vài phút)…");
  run("npx tsx prisma/seed.ts", env);
  log("Đã nạp xong dữ liệu mẫu.");
}

main().catch((e) => fail(e instanceof Error ? e.message : String(e)));
