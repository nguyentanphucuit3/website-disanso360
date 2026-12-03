"use client";

import { useEffect, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { MascotSvg } from "./MascotSvg";
import { useSpeech } from "@/components/hooks/useSpeech";

const LINES = [
  "Xin chào các bạn! Mình là Na – hướng dẫn viên nhí của EduHeritage AI 360°.",
  "Cùng mình tham quan Bảo tàng Tổng hợp tỉnh Quảng Ngãi, Khu lưu niệm Thủ tướng Phạm Văn Đồng và văn hoá Sa Huỳnh qua ảnh 360° nhé!",
  "Hãy bấm vào các điểm sáng màu vàng để xem hiện vật và nghe thuyết minh, rồi vượt qua Thử thách khám phá để nhận điểm.",
  "Có thắc mắc gì, bạn cứ hỏi Trợ lý AI ở góc phải màn hình. Chúc các bạn học thật vui!",
];

export function Mascot() {
  const { speak, stop, speaking, hasVietnamese, supported } = useSpeech();
  const [line, setLine] = useState(0);
  const [typing, setTyping] = useState({ line: 0, n: 0 });
  const [mouth, setMouth] = useState(false);
  const [waving, setWaving] = useState(true);
  const [note, setNote] = useState("");

  // Hiệu ứng gõ chữ trong bong bóng thoại
  useEffect(() => {
    const text = LINES[line];
    let i = 0;
    const t = setInterval(() => {
      i += 2;
      setTyping({ line, n: i });
      if (i >= text.length) clearInterval(t);
    }, 28);
    return () => clearInterval(t);
  }, [line]);

  // Tự chuyển câu khi không đọc
  useEffect(() => {
    if (speaking) return;
    const t = setTimeout(() => setLine((l) => (l + 1) % LINES.length), 7000);
    return () => clearTimeout(t);
  }, [line, speaking]);

  const typed = typing.line === line ? LINES[line].slice(0, typing.n) : "";

  // Miệng cử động khi đang đọc hoặc khi chữ đang hiện
  const talking = speaking || typed.length < LINES[line].length;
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
    if (!supported || !hasVietnamese) {
      setNote("Máy này chưa có giọng đọc tiếng Việt. Hãy mở web bằng Microsoft Edge hoặc điện thoại để nghe Na nói nhé!");
    } else setNote("");
    let idx = 0;
    const sayNext = () => {
      if (idx >= LINES.length) return;
      setLine(idx);
      const ok = speak(LINES[idx], () => {
        idx += 1;
        sayNext();
      });
      if (!ok) return;
    };
    sayNext();
  }

  return (
    <div className="relative flex flex-col items-center">
      <div className="glass relative mb-3 w-full max-w-xs px-4 py-3 text-[0.95rem] font-medium leading-relaxed text-brand-900 sm:max-w-sm">
        <span className="text-sm font-bold text-brand-600">Hướng dẫn viên Na</span>
        <p className="min-h-[4.5rem]" aria-live="polite">
          {typed}
        </p>
        <span className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b border-r border-white/80 bg-white/80" />
      </div>
      <MascotSvg mouthOpen={talking && mouth} waving={waving} className="h-56 w-auto sm:h-64" />
      <button onClick={play} className="btn btn-gold btn-sm btn-shine mt-1" type="button">
        {speaking ? <Square className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        {speaking ? "Dừng thuyết minh" : "Nghe Na giới thiệu"}
      </button>
      {note && <p className="mt-2 max-w-xs text-center text-xs text-white/90">{note}</p>}
    </div>
  );
}
