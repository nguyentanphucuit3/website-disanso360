import type { Metadata } from "next";
import Link from "next/link";
import { Search, Map as MapIcon, Orbit } from "lucide-react";
import { db } from "@/lib/db";
import { PLACE_KINDS, SUBJECTS } from "@/lib/constants";
import { normalize } from "@/lib/text";
import { cn } from "@/lib/utils";
import { PlaceCard } from "@/components/site/PlaceCard";
import { PlacesMapLazy } from "@/components/tour/PlacesMapLazy";

export const metadata: Metadata = {
  title: "Khám phá di sản 360°",
  description: "Danh sách địa điểm di sản Quảng Ngãi: tham quan ảnh 360°, xem tư liệu và làm thử thách tri thức.",
};

type SP = { mon?: string; lop?: string; loai?: string; q?: string; anh360?: string };

function hrefWith(sp: SP, patch: Partial<SP>) {
  const next = { ...sp, ...patch };
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(next)) if (v) qs.set(k, v);
  const s = qs.toString();
  return s ? `/kham-pha?${s}` : "/kham-pha";
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-full px-3 py-1 text-sm font-semibold ring-1 transition",
        active ? "bg-gradient-to-r from-brand-700 to-brand-500 text-gold-400 ring-brand-600" : "bg-white/75 text-brand-800 ring-white hover:bg-white",
      )}
    >
      {children}
    </Link>
  );
}

export default async function ExplorePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const all = await db.place.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ featured: "desc" }, { order: "asc" }],
    include: { _count: { select: { scenes: true } } },
  });
  const grade = Number(sp.lop) || null;
  const q = sp.q ? normalize(sp.q) : "";
  const places = all.filter(
    (p) =>
      (!sp.mon || p.subjects.includes(sp.mon)) &&
      (!grade || p.grades.includes(grade)) &&
      (!sp.loai || p.kind === sp.loai) &&
      (!sp.anh360 || p._count.scenes > 0) &&
      (!q || normalize(`${p.name} ${p.area ?? ""} ${p.summary}`).includes(q)),
  );
  const kinds = [...new Set(all.map((p) => p.kind))];
  const filtered = !!(sp.mon || sp.lop || sp.loai || sp.q || sp.anh360);

  return (
    <div className="space-y-8">
      <header className="glass-blue px-5 py-8 sm:px-10">
        <div className="relative">
          <h1 className="text-3xl font-extrabold sm:text-4xl">
            Khám phá <span className="text-gold">di sản 360°</span>
          </h1>
          <p className="mt-2 max-w-2xl text-white/90">
            Chọn một địa điểm để tham quan không gian 360°, nghe thuyết minh, xem hiện vật và làm thử thách tri thức. Có{" "}
            <strong>{all.length}</strong> địa điểm, trong đó <strong>{all.filter((p) => p._count.scenes).length}</strong> địa điểm đã có
            ảnh 360°.
          </p>
        </div>
      </header>

      <section aria-label="Bộ lọc" className="glass space-y-3 p-4 sm:p-5">
        <form action="/kham-pha" className="flex gap-2">
          {sp.mon && <input type="hidden" name="mon" value={sp.mon} />}
          {sp.lop && <input type="hidden" name="lop" value={sp.lop} />}
          {sp.loai && <input type="hidden" name="loai" value={sp.loai} />}
          {sp.anh360 && <input type="hidden" name="anh360" value={sp.anh360} />}
          <label className="relative flex-1">
            <span className="sr-only">Tìm địa điểm</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-500" />
            <input name="q" defaultValue={sp.q} placeholder="Tìm địa điểm, ví dụ: Sa Huỳnh, Lý Sơn…" className="input !pl-9" />
          </label>
          <button className="btn btn-primary">Tìm</button>
        </form>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-14 text-sm font-bold text-brand-800">Môn</span>
          <Chip href={hrefWith(sp, { mon: undefined })} active={!sp.mon}>
            Tất cả
          </Chip>
          {Object.entries(SUBJECTS).map(([k, v]) => (
            <Chip key={k} href={hrefWith(sp, { mon: k })} active={sp.mon === k}>
              {v}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-14 text-sm font-bold text-brand-800">Lớp</span>
          <Chip href={hrefWith(sp, { lop: undefined })} active={!sp.lop}>
            Tất cả
          </Chip>
          {[6, 7, 8, 9].map((g) => (
            <Chip key={g} href={hrefWith(sp, { lop: String(g) })} active={grade === g}>
              Lớp {g}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-14 text-sm font-bold text-brand-800">Loại</span>
          <Chip href={hrefWith(sp, { loai: undefined })} active={!sp.loai}>
            Tất cả
          </Chip>
          {kinds.map((k) => (
            <Chip key={k} href={hrefWith(sp, { loai: k })} active={sp.loai === k}>
              {PLACE_KINDS[k] ?? k}
            </Chip>
          ))}
          <Chip href={hrefWith(sp, { anh360: sp.anh360 ? undefined : "1" })} active={!!sp.anh360}>
            <Orbit className="mr-1 inline h-3.5 w-3.5" />
            Có ảnh 360°
          </Chip>
        </div>
      </section>

      <section aria-labelledby="ds-dia-diem" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="ds-dia-diem" className="section-bar text-xl sm:text-2xl">
            {filtered ? `Tìm thấy ${places.length} địa điểm` : "Tất cả địa điểm"}
          </h2>
          {filtered && (
            <Link href="/kham-pha" className="text-sm font-bold text-brand-600 hover:underline">
              Xoá bộ lọc
            </Link>
          )}
        </div>
        {places.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {places.map((p, i) => (
              <PlaceCard key={p.id} priority={i < 3} p={{ ...p, sceneCount: p._count.scenes }} />
            ))}
          </div>
        ) : (
          <p className="glass p-6 text-center text-brand-900/75">Không có địa điểm phù hợp. Em thử bỏ bớt bộ lọc nhé.</p>
        )}
      </section>

      <section aria-labelledby="ban-do" className="space-y-4">
        <h2 id="ban-do" className="section-bar text-xl sm:text-2xl">
          <MapIcon className="mr-2 inline h-6 w-6" />
          Bản đồ di sản Quảng Ngãi
        </h2>
        <div className="glass p-2">
          <PlacesMapLazy
            places={places
              .filter((p) => p.lat !== null && p.lng !== null)
              .map((p) => ({ slug: p.slug, name: p.name, area: p.area ?? "", lat: p.lat!, lng: p.lng!, has360: p._count.scenes > 0 }))}
          />
        </div>
        <p className="text-sm text-brand-900/70">Ghim vàng: đã có ảnh 360°. Ghim xanh: đang cập nhật. Vị trí trên bản đồ là gần đúng.</p>
      </section>
    </div>
  );
}
