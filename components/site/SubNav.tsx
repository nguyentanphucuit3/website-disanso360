"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type SubNavItem = { href: string; label: string; exact?: boolean };

/** Thanh chuyển mục trong khu học sinh / giáo viên / quản trị */
export function SubNav({ items, label }: { items: SubNavItem[]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="glass flex gap-1 overflow-x-auto p-1.5">
      {items.map((it) => {
        const active = it.exact ? path === it.href : path === it.href || path.startsWith(`${it.href}/`);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition",
              active ? "bg-gradient-to-r from-brand-700 to-brand-500 text-gold-400 shadow" : "text-brand-800 hover:bg-white/80",
            )}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
