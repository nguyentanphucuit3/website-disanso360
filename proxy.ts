import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

// Kiểm tra nhanh trước khi vào khu học sinh / giáo viên / quản trị.
// Quyền thật vẫn được kiểm tra lại trong từng trang và server action.

const AREAS: { prefix: string; roles: string[] }[] = [
  { prefix: "/hoc-tap", roles: ["STUDENT", "ADMIN"] },
  { prefix: "/giao-vien", roles: ["TEACHER", "ADMIN"] },
  { prefix: "/quan-tri", roles: ["ADMIN"] },
];
const HOME: Record<string, string> = { STUDENT: "/hoc-tap", TEACHER: "/giao-vien", ADMIN: "/quan-tri" };

async function roleOf(req: NextRequest) {
  const token = req.cookies.get("ds360_session")?.value;
  const secret = process.env.SESSION_SECRET;
  if (!token || !secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const area = AREAS.find((a) => pathname === a.prefix || pathname.startsWith(`${a.prefix}/`));
  if (!area) return NextResponse.next();
  const role = await roleOf(req);
  if (!role) {
    const url = new URL("/dang-nhap", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (!area.roles.includes(role)) return NextResponse.redirect(new URL(HOME[role] ?? "/", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/hoc-tap/:path*", "/giao-vien/:path*", "/quan-tri/:path*"],
};
