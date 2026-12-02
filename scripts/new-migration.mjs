// Tạo migration mới từ thay đổi trong prisma/schema.prisma rồi áp dụng vào cơ sở dữ liệu cục bộ.
// Dùng thay `prisma migrate dev` (lệnh đó lỗi "shadow database" với cơ sở dữ liệu cục bộ `prisma dev`).
// Bảng mới được bật RLS luôn để API dữ liệu công khai của Supabase không đọc được.
//
// Cách dùng: npm run db:migration -- ten_thay_doi

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const name = (process.argv[2] || "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "_")
  .replace(/^_+|_+$/g, "");
if (!name) {
  console.error("Cách dùng: npm run db:migration -- ten_thay_doi");
  process.exit(1);
}

const sql = execSync(
  "npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script",
  { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
);
if (!sql.trim() || sql.includes("This is an empty migration")) {
  console.log("Cấu trúc dữ liệu không đổi so với cơ sở dữ liệu: không tạo migration.");
  process.exit(0);
}

const newTables = [...sql.matchAll(/CREATE TABLE "([^"]+)"/g)].map((m) => m[1]);
const rls = newTables.length
  ? `\n-- Chặn API dữ liệu công khai của Supabase cho bảng mới\n${newTables.map((t) => `ALTER TABLE "${t}" ENABLE ROW LEVEL SECURITY;`).join("\n")}\n`
  : "";

const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const dir = path.join("prisma", "migrations", `${stamp}_${name}`);
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, "migration.sql"), sql + rls);
console.log(`Đã tạo ${dir}${path.sep}migration.sql`);

execSync("npx prisma migrate deploy", { stdio: "inherit" });
