"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

/** Nút gửi biểu mẫu có hỏi xác nhận trước (dùng cho xoá, cho làm lại…) */
export function ConfirmButton({ message, className, children }: { message: string; className?: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}
