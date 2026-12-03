"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Send, Volume2, BookOpen, Loader2 } from "lucide-react";
import { useSpeech } from "@/components/hooks/useSpeech";
import { cn } from "@/lib/utils";
import { NO_VIETNAMESE_VOICE } from "@/lib/giong-doc";

type Source = { title: string; source?: string | null; href?: string | null };
type Msg = { role: "user" | "ai"; text: string; sources?: Source[]; suggestions?: string[] };

const DEFAULT_SUGGESTIONS = [
  "Văn hoá Sa Huỳnh nổi tiếng với hình thức mai táng nào?",
  "Đảo Lý Sơn có những danh thắng nào?",
  "Thủ tướng Phạm Văn Đồng quê ở đâu?",
];

/** Hiển thị **đậm** an toàn (không dùng HTML thô) */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>,
      )}
    </>
  );
}

export function ChatPanel({
  placeId,
  greeting = "Xin chào! Em cần AI hỗ trợ gì? Em có thể hỏi về di tích, nhân vật lịch sử, địa lí Quảng Ngãi…",
  suggestions = DEFAULT_SUGGESTIONS,
  className,
  compact = false,
}: {
  placeId?: string;
  greeting?: string;
  suggestions?: string[];
  className?: string;
  compact?: boolean;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "ai", text: greeting, suggestions }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const { speak, stop, speaking } = useSpeech();
  const [noVoiceAt, setNoVoiceAt] = useState<number | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs, loading]);

  async function ask(q: string) {
    const question = q.trim();
    if (!question || loading) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: question }]);
    setLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, placeId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Lỗi");
      setMsgs((m) => [...m, { role: "ai", text: data.answer, sources: data.sources, suggestions: data.suggestions }]);
    } catch (e) {
      setMsgs((m) => [
        ...m,
        { role: "ai", text: e instanceof Error && e.message !== "Lỗi" ? e.message : "Xin lỗi, mình đang gặp sự cố. Em thử lại sau nhé!" },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className={cn("flex-1 space-y-3 overflow-y-auto pr-1", compact ? "max-h-[22rem]" : "")}>
        {msgs.map((m, i) => (
          <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[0.95rem] leading-relaxed shadow-sm",
                m.role === "user"
                  ? "rounded-br-md bg-heritage text-white"
                  : "rounded-bl-md border border-white bg-white/90 text-brand-900",
              )}
            >
              <p className="whitespace-pre-line">
                <Rich text={m.text} />
              </p>
              {m.role === "ai" && i > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (speaking) return stop();
                    setNoVoiceAt(speak(m.text) ? null : i);
                  }}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                >
                  <Volume2 className="h-3.5 w-3.5" /> {speaking ? "Dừng đọc" : "Nghe"}
                </button>
              )}
              {noVoiceAt === i && <p className="mt-1 text-xs text-brand-900/60">{NO_VIETNAMESE_VOICE}</p>}
              {m.sources && m.sources.length > 0 && (
                <div className="mt-2 space-y-1 border-t border-brand-100 pt-2 text-xs text-brand-700">
                  <p className="font-bold">Nguồn tư liệu:</p>
                  {m.sources.map((s, j) => (
                    <p key={j} className="flex items-start gap-1">
                      <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      {s.href ? (
                        <Link href={s.href} className="underline decoration-dotted hover:text-brand-500">
                          {s.title}
                        </Link>
                      ) : (
                        <span>{s.title}</span>
                      )}
                      {s.source && <span className="text-brand-500/80">— {s.source}</span>}
                    </p>
                  ))}
                </div>
              )}
              {m.suggestions && m.suggestions.length > 0 && i === msgs.length - 1 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => ask(s)}
                      className="rounded-full bg-brand-50 px-2.5 py-1 text-left text-xs font-semibold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-100"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-brand-600">
            <Loader2 className="h-4 w-4 animate-spin" /> Trợ lý đang tra cứu tư liệu…
          </div>
        )}
        <div ref={endRef} />
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(input);
        }}
      >
        <label htmlFor={`ai-input-${placeId ?? "all"}`} className="sr-only">
          Câu hỏi cho trợ lý AI
        </label>
        <input
          id={`ai-input-${placeId ?? "all"}`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="input"
          placeholder="Nhập câu hỏi về di sản…"
          maxLength={500}
          autoComplete="off"
        />
        <button className="btn btn-primary px-4" disabled={loading || !input.trim()} type="submit" aria-label="Gửi câu hỏi">
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
