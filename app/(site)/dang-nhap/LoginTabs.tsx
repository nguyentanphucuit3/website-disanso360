"use client";

import { useState } from "react";
import { KeyRound, UserRoundPen } from "lucide-react";
import { NameEntryForm, type ClassOption } from "@/components/site/NameEntryForm";
import { cn } from "@/lib/utils";
import { LoginForm } from "./LoginForm";

/** Học sinh nhập họ tên (mặc định) hoặc đăng nhập bằng tài khoản (thầy cô, quản trị, học sinh đã được cấp tài khoản) */
export function LoginTabs({ classes, next }: { classes: ClassOption[]; next?: string }) {
  const [tab, setTab] = useState<"ten" | "tai-khoan">("ten");
  const tabs = [
    { id: "ten", label: "Nhập họ tên", icon: UserRoundPen },
    { id: "tai-khoan", label: "Có tài khoản", icon: KeyRound },
  ] as const;
  return (
    <div>
      <div role="tablist" aria-label="Cách vào học" className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-brand-50 p-1 ring-1 ring-brand-100">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-sm font-bold transition",
              tab === t.id ? "bg-white text-brand-800 shadow" : "text-brand-700/80 hover:text-brand-800",
            )}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>
      {tab === "ten" ? (
        <NameEntryForm classes={classes} next={next} />
      ) : (
        <>
          <p className="mb-4 text-sm text-brand-900/70">Dành cho thầy cô, quản trị viên và học sinh đã được cấp tài khoản.</p>
          <LoginForm next={next} />
        </>
      )}
    </div>
  );
}
