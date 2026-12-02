"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** Đọc văn bản tiếng Việt bằng giọng đọc có sẵn của trình duyệt (miễn phí) */
export function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  // Máy chủ coi như hỗ trợ để khớp giao diện khi hydrate; trình duyệt kiểm tra thật
  const supported = useSyncExternalStore(noopSubscribe, () => "speechSynthesis" in window, () => true);
  const queue = useRef<string[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!supported) return;
    const pick = () => {
      const voices = window.speechSynthesis.getVoices();
      const vi = voices.filter((v) => v.lang?.toLowerCase().startsWith("vi"));
      const best =
        vi.find((v) => /natural|online/i.test(v.name) && /hoaimy|hoài my/i.test(v.name)) ??
        vi.find((v) => /natural|online/i.test(v.name)) ??
        vi.find((v) => /google/i.test(v.name)) ??
        vi[0] ??
        null;
      setVoice(best);
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pick);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const stop = useCallback(() => {
    queue.current = [];
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setSpeaking(false);
  }, []);

  /** Phát tệp âm thanh thuyết minh (nếu quản trị đã tải lên) */
  const playAudio = useCallback(
    (url: string) => {
      stop();
      const a = new Audio(url);
      audioRef.current = a;
      a.onended = () => setSpeaking(false);
      a.onerror = () => setSpeaking(false);
      setSpeaking(true);
      void a.play().catch(() => setSpeaking(false));
    },
    [stop],
  );

  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      if (!supported) return false;
      stop();
      // Chia câu để tránh giới hạn độ dài của một số trình duyệt
      const parts = text
        .replace(/\*\*/g, "")
        .split(/(?<=[.!?…])\s+/)
        .filter((s) => s.trim());
      queue.current = parts;
      setSpeaking(true);
      const next = () => {
        const s = queue.current.shift();
        if (!s) {
          setSpeaking(false);
          onEnd?.();
          return;
        }
        const u = new SpeechSynthesisUtterance(s);
        u.lang = "vi-VN";
        if (voice) u.voice = voice;
        u.rate = 1;
        u.pitch = 1.05;
        u.onend = next;
        u.onerror = () => {
          queue.current = [];
          setSpeaking(false);
        };
        window.speechSynthesis.speak(u);
      };
      next();
      return true;
    },
    [supported, voice, stop],
  );

  return { speak, stop, playAudio, speaking, hasVietnamese: !!voice, supported };
}
