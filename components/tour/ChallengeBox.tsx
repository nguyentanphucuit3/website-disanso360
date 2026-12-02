"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Brain, Lightbulb, CheckCircle2, XCircle, Loader2, RotateCcw, Trophy, ArrowRight } from "lucide-react";
import { startChallenge, checkAnswer, getHint, currentTier, type ChallengeStart } from "@/app/actions/challenge";
import { cn } from "@/lib/utils";

const TIER_STYLE: Record<string, string> = {
  CO_BAN: "bg-orange-100 text-orange-700 ring-orange-200",
  CUNG_CO: "bg-brand-100 text-brand-700 ring-brand-200",
  NANG_CAO: "bg-green-100 text-green-700 ring-green-200",
};
const LETTERS = ["A", "B", "C", "D", "E", "F"];

type Result = { correct: boolean; answerIndex: number; explanation: string | null };

export function ChallengeBox({ placeId, placeName, questionCount }: { placeId: string; placeName: string; questionCount: number }) {
  const [data, setData] = useState<ChallengeStart | null>(null);
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [seen, setSeen] = useState<string[]>([]);
  const [after, setAfter] = useState<{ tierLabel: string; tier: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const done = data && idx >= data.questions.length;
  const q = data && !done ? data.questions[idx] : null;

  function begin() {
    setError(null);
    startTransition(async () => {
      try {
        const d = await startChallenge(placeId, seen);
        setData(d);
        setIdx(0);
        setScore(0);
        setChosen(null);
        setResult(null);
        setHint(null);
        setAfter(null);
        setSeen((s) => [...s, ...d.questions.map((x) => x.id)].slice(-150));
      } catch {
        setError("Chưa tải được câu hỏi, em thử lại nhé.");
      }
    });
  }

  function choose(i: number) {
    if (!q || result || pending) return;
    setChosen(i);
    startTransition(async () => {
      try {
        const r = await checkAnswer(q.id, i, !!hint);
        setResult(r);
        if (r.correct) setScore((s) => s + 1);
      } catch {
        setError("Không gửi được câu trả lời, em thử lại nhé.");
        setChosen(null);
      }
    });
  }

  function askHint() {
    if (!q || hint || pending) return;
    startTransition(async () => {
      try {
        const h = await getHint(q.id, placeId);
        setHint(h.hint);
      } catch {
        setHint("Chưa lấy được gợi ý, em đọc kĩ phần giới thiệu địa điểm nhé.");
      }
    });
  }

  function next() {
    const last = data && idx + 1 >= data.questions.length;
    setIdx((v) => v + 1);
    setChosen(null);
    setResult(null);
    setHint(null);
    if (last && data?.loggedIn) {
      startTransition(async () => {
        try {
          setAfter(await currentTier(placeId));
        } catch {
          // bỏ qua
        }
      });
    }
  }

  return (
    <section aria-labelledby="thu-thach" className="glass p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="thu-thach" className="flex items-center gap-2 text-lg font-extrabold text-brand-800">
          <Brain className="h-5 w-5 text-brand-600" /> Thử thách khám phá
        </h2>
        {data && (
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold ring-1", TIER_STYLE[data.tier])}>Mức {data.tierLabel}</span>
        )}
      </div>

      {questionCount === 0 ? (
        <p className="mt-3 text-sm text-brand-900/75">Địa điểm này chưa có câu hỏi. Thầy cô sẽ bổ sung sớm!</p>
      ) : !data ? (
        <div className="mt-3 space-y-3 text-sm text-brand-900/80">
          <p>
            Trả lời 5 câu hỏi về <strong>{placeName}</strong>. Độ khó tự điều chỉnh theo kết quả của em; khi bí, hãy bấm{" "}
            <em>Gợi ý từ AI</em>.
          </p>
          <button type="button" onClick={begin} disabled={pending} className="btn btn-gold btn-shine w-full">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />} Bắt đầu thử thách
          </button>
        </div>
      ) : done ? (
        <div className="mt-4 space-y-3 text-center">
          <Trophy className="mx-auto h-12 w-12 text-gold-500" />
          <p className="text-3xl font-extrabold text-brand-800">
            {score}/{data.questions.length}
          </p>
          <p className="text-sm text-brand-900/80">
            {score === data.questions.length
              ? "Xuất sắc! Em đã trả lời đúng tất cả."
              : score / data.questions.length >= 0.6
                ? "Rất tốt! Tiếp tục khám phá để hiểu sâu hơn nhé."
                : "Em hãy xem lại phần giới thiệu và tham quan kĩ hơn rồi thử lại nhé."}
          </p>
          {after && (
            <p className="text-sm">
              Mức năng lực hiện tại:{" "}
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold ring-1", TIER_STYLE[after.tier])}>{after.tierLabel}</span>
            </p>
          )}
          {!data.loggedIn && (
            <p className="rounded-xl bg-white/70 p-2 text-xs text-brand-900/75">
              <Link href={`/dang-nhap?next=/kham-pha`} className="font-bold text-brand-600 underline">
                Đăng nhập
              </Link>{" "}
              để lưu kết quả và nhận câu hỏi phù hợp với năng lực.
            </p>
          )}
          <button type="button" onClick={begin} disabled={pending} className="btn btn-primary w-full">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />} Lượt mới
          </button>
        </div>
      ) : q ? (
        <div className="mt-3 space-y-3">
          <div className="flex items-center gap-1.5" aria-label={`Câu ${idx + 1} trên ${data.questions.length}`}>
            {data.questions.map((x, i) => (
              <span key={x.id} className={cn("h-1.5 flex-1 rounded-full", i < idx ? "bg-brand-500" : i === idx ? "bg-gold-400" : "bg-brand-100")} />
            ))}
          </div>
          <p className="text-xs font-semibold text-brand-600">
            Câu {idx + 1} · {q.levelLabel}
          </p>
          <p className="font-bold leading-snug text-brand-950">{q.text}</p>
          <ul className="space-y-2">
            {q.options.map((o, i) => {
              const isAns = result && i === result.answerIndex;
              const isWrong = result && i === chosen && !result.correct;
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => choose(i)}
                    disabled={!!result || pending}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left text-sm ring-1 transition",
                      isAns
                        ? "bg-green-50 font-semibold text-green-800 ring-green-400"
                        : isWrong
                          ? "bg-red-50 text-red-700 ring-red-300"
                          : chosen === i
                            ? "bg-brand-50 ring-brand-400"
                            : "bg-white/80 ring-white hover:bg-white hover:ring-brand-300",
                    )}
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-brand-100 text-xs font-bold text-brand-700">{LETTERS[i]}</span>
                    <span className="pt-0.5">{o}</span>
                    {isAns && <CheckCircle2 className="ml-auto h-5 w-5 shrink-0 text-green-600" />}
                    {isWrong && <XCircle className="ml-auto h-5 w-5 shrink-0 text-red-500" />}
                  </button>
                </li>
              );
            })}
          </ul>

          {hint && !result && (
            <p className="whitespace-pre-line rounded-xl bg-gold-300/30 p-3 text-sm text-brand-950 ring-1 ring-gold-400/60">
              <Lightbulb className="mr-1 inline h-4 w-4 text-gold-600" />
              {hint}
            </p>
          )}
          {result && (
            <div
              className={cn("rounded-xl p-3 text-sm ring-1", result.correct ? "bg-green-50 text-green-900 ring-green-200" : "bg-orange-50 text-orange-900 ring-orange-200")}
              role="status"
            >
              <p className="font-bold">{result.correct ? "Chính xác!" : "Chưa đúng rồi."}</p>
              {result.explanation && <p className="mt-1">{result.explanation}</p>}
            </div>
          )}
          {q.source && <p className="text-xs text-brand-900/55">Nguồn: {q.source}</p>}

          <div className="flex gap-2">
            {!result ? (
              <button type="button" onClick={askHint} disabled={!!hint || pending} className="btn btn-ghost btn-sm flex-1 !text-brand-700 !ring-brand-200">
                {pending && chosen === null ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lightbulb className="h-4 w-4" />} Gợi ý từ AI
              </button>
            ) : (
              <button type="button" onClick={next} className="btn btn-primary btn-sm flex-1">
                {idx + 1 >= data.questions.length ? "Xem kết quả" : "Câu tiếp theo"} <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ) : null}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </section>
  );
}
