"use client";

import { useEffect, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { MascotSvg } from "./MascotSvg";
import { HuySvg } from "./HuySvg";
import { useSpeech } from "@/components/hooks/useSpeech";
import { NO_VIETNAMESE_VOICE } from "@/lib/giong-doc";
import { GUIDE_NAMES, MASCOT_LINES as LINES } from "@/lib/mascot";
import { cn } from "@/lib/utils";

/** Hai hướng dẫn viên nhí Huy và Lưu đứng cạnh nhau, thay phiên nói trong một bong bóng thoại */
export function Mascot() {
  const { speak, stop, speaking } = useSpeech();
  const [line, setLine] = useState(0);
  const [typing, setTyping] = useState({ line: 0, n: 0 });
  const [mouth, setMouth] = useState(false);
  const [waving, setWaving] = useState(true);
  const [note, setNote] = useState("");

  const { who, text } = LINES[line];

  // Hiệu ứng gõ chữ trong bong bóng thoại
  useEffect(() => {
    const full = LINES[line].text;
    let i = 0;
    const t = setInterval(() => {
      i += 2;
      setTyping({ line, n: i });
      if (i >= full.length) clearInterval(t);
    }, 28);
    return () => clearInterval(t);
  }, [line]);

  // Tự chuyển lượt nói khi không đọc
  useEffect(() => {
    if (speaking) return;
    const t = setTimeout(() => setLine((l) => (l + 1) % LINES.length), 7000);
    return () => clearTimeout(t);
  }, [line, speaking]);

  const typed = typing.line === line ? text.slice(0, typing.n) : "";

  // Miệng bạn đang nói cử động khi đang đọc hoặc khi chữ đang hiện
  const talking = speaking || typed.length < text.length;
  useEffect(() => {
    if (!talking) return;
    const t = setInterval(() => setMouth((m) => !m), 150);
    return () => clearInterval(t);
  }, [talking]);

  useEffect(() => {
    const t = setTimeout(() => setWaving(false), 4000);
    return () => clearTimeout(t);
  }, []);

  function play() {
    if (speaking) {
      stop();
      return;
    }
    setWaving(true);
    setTimeout(() => setWaving(false), 3000);
    setNote("");
    let idx = 0;
    const sayNext = () => {
      if (idx >= LINES.length) return;
      setLine(idx);
      const ok = speak(LINES[idx].text, () => {
        idx += 1;
        sayNext();
      });
      if (!ok) setNote(NO_VIETNAMESE_VOICE);
    };
    sayNext();
  }

  const huyTalks = who === "huy";
  const figure = (active: boolean) =>
    cn("h-44 w-auto transition duration-500 sm:h-56", active ? "scale-105" : "scale-95 opacity-80 saturate-[0.85]");

  return (
    <div className="relative flex flex-col items-center">
      <div className="glass relative mb-3 w-full max-w-sm px-4 py-3 text-[0.95rem] font-medium leading-relaxed text-brand-900">
        <span className="text-sm font-bold text-brand-600">Hướng dẫn viên Huy và Lưu</span>
        <p className="min-h-[4.5rem]" aria-live="polite">
          <strong className="text-brand-700">{GUIDE_NAMES[who]}: </strong>
          {typed}
        </p>
        {/* đuôi bong bóng chỉ về bạn đang nói */}
        <span
          className={cn(
            "absolute -bottom-2 h-4 w-4 rotate-45 border-b border-r border-white/80 bg-white/80 transition-all duration-500",
            huyTalks ? "left-[27%]" : "left-[69%]",
          )}
        />
      </div>
      <div className="flex items-end justify-center gap-1 sm:gap-3">
        <HuySvg uid="home-huy" mouthOpen={huyTalks && talking && mouth} waving={waving && (huyTalks || !speaking)} className={figure(huyTalks)} />
        <MascotSvg uid="home-luu" mouthOpen={!huyTalks && talking && mouth} waving={waving && (!huyTalks || !speaking)} className={figure(!huyTalks)} />
      </div>
      <button onClick={play} className="btn btn-gold btn-sm btn-shine mt-1" type="button">
        {speaking ? <Square className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        {speaking ? "Dừng thuyết minh" : "Nghe Huy và Lưu giới thiệu"}
      </button>
      {note && <p className="mt-2 max-w-xs text-center text-xs text-white/90">{note}</p>}
    </div>
  );
}
