import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Hourglass,
  ImageIcon,
  MessageSquareText,
  PlayCircle,
  TrendingUp,
  XCircle,
  Lock,
} from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { getStudentAssignment, visitedPlaceIds, type StudentAssignment } from "@/lib/assignment";
import { LEVEL_LABEL } from "@/lib/constants";
import { cn, fmtDate, fmtScore } from "@/lib/utils";
import { startAssignment, submitPost, submitPre } from "@/app/actions/student";
import { QuizFormLazy } from "@/components/learn/QuizFormLazy";
import type { QuizQuestion } from "@/components/learn/QuizForm";

export const metadata: Metadata = { title: "Làm nhiệm vụ" };

const STEPS = ["Kiểm tra đầu vào", "Tham quan & học cùng AI", "Kiểm tra sau trải nghiệm", "Kết quả & khảo sát"];

function toQuiz(list: StudentAssignment["questions"]): QuizQuestion[] {
  // Không gửi đáp án xuống trình duyệt
  return list.map((q) => ({
    id: q.questionId,
    type: q.question.type,
    text: q.question.text,
    options: q.question.options,
    points: q.question.points,
    levelLabel: LEVEL_LABEL[q.question.level],
  }));
}

function Stepper({ step, hasPre }: { step: number; hasPre: boolean }) {
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {STEPS.map((s, i) => {
        const n = i + 1;
        const skipped = n === 1 && !hasPre;
        const state = skipped ? "skip" : n < step ? "done" : n === step ? "now" : "next";
        return (
          <li
            key={s}
            className={cn(
              "flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-semibold ring-1",
              state === "now" && "bg-gradient-to-r from-brand-700 to-brand-500 text-gold-400 ring-brand-600 shadow",
              state === "done" && "bg-green-50 text-green-700 ring-green-200",
              (state === "next" || state === "skip") && "bg-white/70 text-brand-900/60 ring-white",
            )}
            aria-current={state === "now" ? "step" : undefined}
          >
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/80 text-xs font-extrabold text-brand-700">
              {state === "done" ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : n}
            </span>
            <span className={cn(skipped && "line-through")}>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default async function AssignmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ buoc?: string }>;
}) {
  const user = await requireRole("STUDENT");
  const [{ id }, { buoc }] = await Promise.all([params, searchParams]);
  const a = await getStudentAssignment(user, id);
  if (!a) notFound();

  const sub = await db.submission.findUnique({
    where: { assignmentId_studentId: { assignmentId: a.id, studentId: user.id } },
    include: { answers: { where: { phase: "POST" } } },
  });
  const pre = a.questions.filter((q) => q.phase === "PRE");
  const post = a.questions.filter((q) => q.phase === "POST");
  const hasPre = pre.length > 0;
  const step = sub?.submittedAt ? 4 : hasPre && !sub?.preDoneAt ? 1 : buoc === "kiem-tra-sau" && sub ? 3 : 2;
  const visited = await visitedPlaceIds(user.id, a.places.map((p) => p.placeId), sub?.startedAt);
  const survey = sub?.submittedAt ? await db.surveyResponse.findFirst({ where: { userId: user.id, assignmentId: a.id }, select: { id: true } }) : null;
  const closed = !a.isOpen && !sub?.submittedAt;

  return (
    <div className="space-y-6">
      <Link href="/hoc-tap" className="inline-flex items-center gap-1 text-sm font-bold text-brand-600 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Danh sách nhiệm vụ
      </Link>

      <header className="glass p-5 sm:p-7">
        <h1 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">{a.title}</h1>
        <p className="mt-1 text-sm text-brand-900/70">
          Lớp {a.class.name} · Giáo viên {a.teacher.fullName}
          {a.dueAt && (
            <>
              {" "}
              · <CalendarClock className="inline h-4 w-4" /> Hạn nộp {fmtDate(a.dueAt, true)}
            </>
          )}
        </p>
        {a.description && <p className="mt-3 whitespace-pre-line text-brand-950">{a.description}</p>}
        <div className="mt-5">
          <Stepper step={step} hasPre={hasPre} />
        </div>
      </header>

      {closed ? (
        <div className="glass flex items-center gap-3 p-6 text-brand-900/80">
          <Lock className="h-6 w-6 text-brand-600" /> Nhiệm vụ đã đóng. Em hãy liên hệ thầy cô nếu cần làm lại.
        </div>
      ) : step === 1 ? (
        <section aria-labelledby="buoc-1" className="space-y-4">
          <div className="glass-blue p-5">
            <div className="relative">
              <h2 id="buoc-1" className="text-xl font-extrabold">
                Bước 1 · Kiểm tra đầu vào ({pre.length} câu)
              </h2>
              <p className="mt-1 text-sm text-white/90">
                Em làm bài này <strong>trước khi tham quan</strong> để biết mình đã hiểu bao nhiêu. Không cần lo lắng – kết quả giúp đo
                sự tiến bộ của em sau khi học.
              </p>
            </div>
          </div>
          <QuizFormLazy draftKey={`ds360-${a.id}-pre`} questions={toQuiz(pre)} action={submitPre.bind(null, a.id)} submitLabel="Nộp bài đầu vào" />
        </section>
      ) : step === 2 ? (
        <section aria-labelledby="buoc-2" className="space-y-4">
          {!sub ? (
            <form action={startAssignment.bind(null, a.id)} className="glass flex flex-wrap items-center justify-between gap-3 p-5">
              <p className="font-semibold text-brand-900">Sẵn sàng chưa? Bấm bắt đầu để thầy cô theo dõi quá trình học của em.</p>
              <button className="btn btn-gold btn-shine">
                <PlayCircle className="h-5 w-5" /> Bắt đầu nhiệm vụ
              </button>
            </form>
          ) : (
            hasPre && (
              <p className="glass p-4 text-brand-900">
                Điểm kiểm tra đầu vào: <strong className="text-xl text-brand-700">{fmtScore(sub.preScore)}</strong>/10. Giờ hãy tham quan
                để hiểu sâu hơn nhé!
              </p>
            )
          )}
          <h2 id="buoc-2" className="section-bar text-xl">
            Bước 2 · Tham quan & học cùng AI
          </h2>
          <p className="text-sm text-brand-900/80">
            Mở từng địa điểm, xoay ảnh 360°, bấm vào các <strong>điểm sáng</strong> để xem hiện vật, nghe thuyết minh, hỏi Trợ lý AI và làm{" "}
            <em>Thử thách khám phá</em>.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {a.places.map(({ place }) => (
              <li key={place.id}>
                <Link href={`/kham-pha/${place.slug}`} className="glass tile-3d flex h-full flex-col overflow-hidden p-3">
                  <span className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-brand-100">
                    {place.coverImage ? (
                      <Image src={place.coverImage} alt={`Ảnh ${place.name}`} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" />
                    ) : (
                      <ImageIcon className="m-auto h-10 w-10 text-brand-400" />
                    )}
                    {visited.has(place.id) && (
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-green-600 px-2 py-0.5 text-xs font-bold text-white shadow">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Đã tham quan
                      </span>
                    )}
                  </span>
                  <span className="mt-2 font-extrabold text-brand-800">{place.name}</span>
                  <span className="line-clamp-2 text-sm text-brand-900/75">{place.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
          {sub && (
            <div className="glass flex flex-wrap items-center justify-between gap-3 p-5">
              <p className="text-sm text-brand-900/80">
                Đã tham quan {visited.size}/{a.places.length} địa điểm.
                {visited.size < a.places.length && " Em nên tham quan hết trước khi làm bài nhé."}
              </p>
              <Link href={`/hoc-tap/nhiem-vu/${a.id}?buoc=kiem-tra-sau`} className="btn btn-primary btn-shine">
                Làm bài kiểm tra sau <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          )}
        </section>
      ) : step === 3 ? (
        <section aria-labelledby="buoc-3" className="space-y-4">
          <div className="glass-blue p-5">
            <div className="relative">
              <h2 id="buoc-3" className="text-xl font-extrabold">
                Bước 3 · Kiểm tra sau trải nghiệm ({post.length} câu)
              </h2>
              <p className="mt-1 text-sm text-white/90">
                Phần trắc nghiệm được chấm ngay; phần tự luận thầy cô sẽ chấm và nhận xét. Em có thể{" "}
                <Link href={`/hoc-tap/nhiem-vu/${a.id}`} className="font-bold text-gold-400 underline">
                  quay lại tham quan
                </Link>{" "}
                – bài làm được lưu nháp trên máy.
              </p>
            </div>
          </div>
          {post.length ? (
            <QuizFormLazy draftKey={`ds360-${a.id}-post`} questions={toQuiz(post)} action={submitPost.bind(null, a.id)} submitLabel="Nộp bài" />
          ) : (
            <p className="glass p-5">Nhiệm vụ này không có bài kiểm tra sau.</p>
          )}
        </section>
      ) : sub ? (
        <Result a={a} sub={sub} hasPre={hasPre} surveyDone={!!survey} />
      ) : null}
    </div>
  );
}

function Result({
  a,
  sub,
  hasPre,
  surveyDone,
}: {
  a: StudentAssignment;
  sub: NonNullable<Awaited<ReturnType<typeof db.submission.findUnique>>> & { answers: { questionId: string; choiceIndex: number | null; text: string | null; isCorrect: boolean | null; score: number | null; teacherComment: string | null }[] };
  hasPre: boolean;
  surveyDone: boolean;
}) {
  const post = a.questions.filter((q) => q.phase === "POST");
  const byQ = new Map(sub.answers.map((x) => [x.questionId, x]));
  const graded = sub.status === "GRADED";
  const delta = graded && hasPre && sub.preScore !== null && sub.postScore !== null ? sub.postScore - sub.preScore : null;

  return (
    <section aria-labelledby="ket-qua" className="space-y-5">
      <h2 id="ket-qua" className="section-bar text-xl">
        Bước 4 · Kết quả của em
      </h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {hasPre && (
          <div className="glass p-5 text-center">
            <p className="text-sm font-semibold text-brand-900/70">Trước trải nghiệm</p>
            <p className="text-4xl font-extrabold text-brand-700">{fmtScore(sub.preScore)}</p>
          </div>
        )}
        <div className="glass p-5 text-center">
          <p className="text-sm font-semibold text-brand-900/70">Sau trải nghiệm</p>
          {graded ? (
            <p className="text-4xl font-extrabold text-green-600">{fmtScore(sub.postScore)}</p>
          ) : (
            <p className="mt-2 flex items-center justify-center gap-1 font-bold text-[#6b4e00]">
              <Hourglass className="h-5 w-5" /> Chờ chấm tự luận
            </p>
          )}
          <p className="text-xs text-brand-900/60">
            Trắc nghiệm: {fmtScore(sub.postMcqEarned)} điểm · Tổng tối đa {fmtScore(sub.maxPoints)}
          </p>
        </div>
        {delta !== null && (
          <div className="glass p-5 text-center">
            <p className="text-sm font-semibold text-brand-900/70">Tiến bộ</p>
            <p className={cn("flex items-center justify-center gap-1 text-4xl font-extrabold", delta >= 0 ? "text-green-600" : "text-orange-600")}>
              <TrendingUp className="h-8 w-8" /> {delta >= 0 ? "+" : ""}
              {fmtScore(delta)}
            </p>
          </div>
        )}
      </div>

      {sub.teacherComment && (
        <div className="glass flex gap-3 p-5">
          <MessageSquareText className="h-6 w-6 shrink-0 text-brand-600" />
          <div>
            <p className="font-bold text-brand-800">Nhận xét của thầy cô</p>
            <p className="whitespace-pre-line text-brand-950">{sub.teacherComment}</p>
          </div>
        </div>
      )}

      {!surveyDone && (
        <div className="glass-blue flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="relative font-semibold">Em dành 1 phút làm khảo sát về trải nghiệm học tập nhé!</p>
          <Link href={`/hoc-tap/khao-sat?nhiem-vu=${a.id}`} className="btn btn-gold btn-sm relative">
            <ClipboardCheck className="h-4 w-4" /> Làm khảo sát
          </Link>
        </div>
      )}

      <div className="glass p-5 sm:p-6">
        <h3 className="mb-4 text-lg font-extrabold text-brand-800">Xem lại bài làm</h3>
        <ol className="space-y-4">
          {post.map((q, n) => {
            const ans = byQ.get(q.questionId);
            const Q = q.question;
            return (
              <li key={q.questionId} className="rounded-2xl bg-white/80 p-4 ring-1 ring-white">
                <p className="text-xs font-semibold text-brand-600">
                  Câu {n + 1} · {Q.type === "ESSAY" ? "Tự luận" : "Trắc nghiệm"} · {Q.points} điểm
                  {Q.source && <span className="font-normal text-brand-900/60"> · Nguồn: {Q.source}</span>}
                </p>
                <p className="mt-1 font-bold text-brand-950">{Q.text}</p>
                {Q.type === "MCQ" ? (
                  <>
                    <ul className="mt-2 space-y-1 text-sm">
                      {Q.options.map((o, i) => (
                        <li
                          key={i}
                          className={cn(
                            "flex items-center gap-2 rounded-lg px-2 py-1",
                            i === Q.answerIndex && "bg-green-50 font-semibold text-green-800",
                            i === ans?.choiceIndex && i !== Q.answerIndex && "bg-red-50 text-red-700",
                          )}
                        >
                          {i === Q.answerIndex ? (
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                          ) : i === ans?.choiceIndex ? (
                            <XCircle className="h-4 w-4 text-red-500" />
                          ) : (
                            <span className="h-4 w-4" />
                          )}
                          {o}
                          {i === ans?.choiceIndex && <span className="text-xs">(em chọn)</span>}
                        </li>
                      ))}
                    </ul>
                    {ans?.choiceIndex === null && <p className="mt-1 text-sm text-orange-700">Em chưa trả lời câu này.</p>}
                    {Q.explanation && <p className="mt-2 text-sm text-brand-900/80">💡 {Q.explanation}</p>}
                  </>
                ) : (
                  <>
                    <p className="mt-2 whitespace-pre-line rounded-xl bg-brand-50 p-3 text-sm">{ans?.text || <em>Em bỏ trống câu này.</em>}</p>
                    <p className="mt-2 text-sm font-semibold text-brand-800">
                      Điểm: {ans?.score !== null && ans?.score !== undefined ? `${fmtScore(ans.score)}/${Q.points}` : "đang chờ chấm"}
                    </p>
                    {ans?.teacherComment && <p className="text-sm text-brand-900/80">Thầy cô nhận xét: {ans.teacherComment}</p>}
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
