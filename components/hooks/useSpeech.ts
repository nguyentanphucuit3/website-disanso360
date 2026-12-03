"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { recordedUrl } from "@/lib/giong-doc";

const noopSubscribe = () => () => {};

/**
 * Đọc văn bản tiếng Việt, theo thứ tự ưu tiên:
 * 1. File MP3 tạo sẵn bằng Piper (`npm run giong-doc`): nghe được trên mọi máy.
 * 2. Giọng tiếng Việt có sẵn trong trình duyệt (Edge, điện thoại…), cho nội dung chưa có file
 *    như câu trả lời của Trợ lý AI.
 * 3. Máy không có giọng tiếng Việt thì không đọc (speak trả về false), không bao giờ đọc bằng giọng nước ngoài.
 */
export function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const synth = useSyncExternalStore(noopSubscribe, () => "speechSynthesis" in window, () => false);
  const queue = useRef<string[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Mỗi lần đọc mới tăng số này; sự kiện của lần đọc cũ (bị dừng) sẽ bị bỏ qua
  const run = useRef(0);

  useEffect(() => {
    if (!synth) return;
    const pick = () => {
      const vi = window.speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith("vi"));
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
  }, [synth]);

  useEffect(() => () => audioRef.current?.pause(), []);

  const stop = useCallback(() => {
    run.current++;
    queue.current = [];
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    audioRef.current?.pause();
    setSpeaking(false);
  }, []);

  /** Đọc bằng giọng tiếng Việt của trình duyệt; false nếu máy không có */
  const speakWithVoice = useCallback(
    (text: string, onEnd?: () => void) => {
      if (!synth || !voice) return false;
      const id = ++run.current;
      // Chia câu để tránh giới hạn độ dài của một số trình duyệt
      queue.current = text
        .replace(/\*\*/g, "")
        .split(/(?<=[.!?…])\s+/)
        .filter((s) => s.trim());
      setSpeaking(true);
      const next = () => {
        if (id !== run.current) return;
        const s = queue.current.shift();
        if (!s) {
          setSpeaking(false);
          onEnd?.();
          return;
        }
        const u = new SpeechSynthesisUtterance(s);
        u.lang = voice.lang || "vi-VN";
        u.voice = voice;
        u.pitch = 1.05;
        u.onend = next;
        u.onerror = () => {
          if (id !== run.current) return;
          queue.current = [];
          setSpeaking(false);
        };
        window.speechSynthesis.speak(u);
      };
      next();
      return true;
    },
    [synth, voice],
  );

  /** Phát một file âm thanh (file tạo sẵn hoặc file quản trị đã tải lên) */
  const playAudio = useCallback(
    (url: string, onEnd?: () => void, onFail?: () => void) => {
      stop();
      const id = ++run.current;
      // Dùng lại một phần tử audio để đọc nối nhiều đoạn (Huy và Lưu) không bị trình duyệt chặn
      const a = (audioRef.current ??= new Audio());
      a.onended = () => {
        if (id !== run.current) return;
        setSpeaking(false);
        onEnd?.();
      };
      a.onerror = () => {
        if (id !== run.current) return;
        setSpeaking(false);
        onFail?.();
      };
      a.src = url;
      setSpeaking(true);
      void a.play().catch((e: unknown) => {
        if (id === run.current && !(e instanceof DOMException && e.name === "AbortError")) setSpeaking(false);
      });
    },
    [stop],
  );

  /** Đọc một đoạn văn. Trả về false khi máy không đọc được tiếng Việt. */
  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      const url = recordedUrl(text);
      if (url) {
        playAudio(url, onEnd, () => speakWithVoice(text, onEnd));
        return true;
      }
      stop();
      return speakWithVoice(text, onEnd);
    },
    [playAudio, speakWithVoice, stop],
  );

  /** Đoạn văn này có đọc được bằng tiếng Việt trên máy này không */
  const canSpeak = useCallback((text: string) => !!recordedUrl(text) || (synth && !!voice), [synth, voice]);

  return { speak, stop, playAudio, speaking, canSpeak };
}
