"use client";

import { startTransition, useActionState, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Loader2, MapPin, Plus, Save, Search, Sparkles, X } from "lucide-react";
import type { FormState } from "@/app/actions/auth";
import { LEVEL_LABEL } from "@/lib/constants";
import { cn, shuffle, slugify } from "@/lib/utils";

type Level = keyof typeof LEVEL_LABEL;
export type PlaceOpt = { id: string; name: string; grades: number[]; has360: boolean };
export type QOpt = {
  id: string;
  type: "MCQ" | "ESSAY";
  text: string;
  level: Level;
  grade: number | null;
  placeId: string | null;
  points: number;
  figure: boolean;
};
export type AssignmentInitial = {
  title: string;
  description: string;
  classId: string;
  dueAt: string;
  isOpen: boolean;
  places: string[];
  pre: string[];
  post: string[];
};

const PAGE = 40;

function pickMix(pool: QOpt[], n: number) {
  // 40% nhận biết, 40% thông hiểu, 20% vận dụng (lấy bù nếu thiếu)
  const want: Level[] = ["NHAN_BIET", "THONG_HIEU", "NHAN_BIET", "THONG_HIEU", "VAN_DUNG"];
  const rest = shuffle(pool);
  const out: QOpt[] = [];
  for (let i = 0; out.length < n && rest.length; i++) {
    const lv = want[i % want.length];
    const k = rest.findIndex((q) => q.level === lv);
    out.push(rest.splice(k >= 0 ? k : 0, 1)[0]);
  }
  return out;
}

export function AssignmentForm({
  classes,
  places,
  questions,
  initial,
  locked = false,
  action,
}: {
  classes: { id: string; name: string; grade: number }[];
  places: PlaceOpt[];
  questions: QOpt[];
  initial?: AssignmentInitial;
  locked?: boolean;
  action: (s: FormState, fd: FormData) => Promise<FormState>;
}) {
  const [state, run, pending] = useActionState(action, undefined);
  const [classId, setClassId] = useState(initial?.classId ?? classes[0]?.id ?? "");
  const [sel, setSel] = useState<string[]>(initial?.places ?? []);
  const [pre, setPre] = useState<string[]>(initial?.pre ?? []);
  const [post, setPost] = useState<string[]>(initial?.post ?? []);
  const [scope, setScope] = useState<"places" | "grade" | "all">(initial?.places.length ? "places" : "grade");
  const [level, setLevel] = useState<"" | Level>("");
  const [type, setType] = useState<"" | "MCQ" | "ESSAY">("");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const grade = classes.find((c) => c.id === classId)?.grade ?? null;
  const byId = useMemo(() => new Map(questions.map((x) => [x.id, x])), [questions]);
  const placeName = useMemo(() => new Map(places.map((p) => [p.id, p.name])), [places]);

  const filtered = useMemo(() => {
    const needle = slugify(q);
    return questions.filter(
      (x) =>
        (scope === "all" || (scope === "places" ? x.placeId !== null && sel.includes(x.placeId) : x.grade === grade)) &&
        (!level || x.level === level) &&
        (!type || x.type === type) &&
        (!needle || slugify(x.text).includes(needle)),
    );
  }, [questions, scope, sel, grade, level, type, q]);

  const togglePlace = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const add = (list: "pre" | "post", id: string) => (list === "pre" ? setPre : setPost)((s) => (s.includes(id) ? s : [...s, id]));
  const remove = (list: "pre" | "post", id: string) => (list === "pre" ? setPre : setPost)((s) => s.filter((x) => x !== id));
  const move = (list: "pre" | "post", i: number, d: -1 | 1) =>
    (list === "pre" ? setPre : setPost)((s) => {
      const j = i + d;
      if (j < 0 || j >= s.length) return s;
      const c = [...s];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  function quickPick() {
    const base = questions.filter((x) => (sel.length ? x.placeId !== null && sel.includes(x.placeId) : x.grade === grade) && !x.figure);
    const mcq = base.filter((x) => x.type === "MCQ");
    const a = pickMix(mcq, 5);
    const b = pickMix(
      mcq.filter((x) => !a.includes(x)),
      5,
    );
    const essay = shuffle(base.filter((x) => x.type === "ESSAY"))[0];
    setPre(a.map((x) => x.id));
    setPost([...b, ...(essay ? [essay] : [])].map((x) => x.id));
  }

  const totalPoints = (ids: string[]) => ids.reduce((s, id) => s + (byId.get(id)?.points ?? 0), 0);

  const listBox = (name: "pre" | "post", ids: string[], title: string, hint: string) => (
    <div className="rounded-2xl bg-white/80 p-4 ring-1 ring-white">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-extrabold text-brand-800">
          {title} <span className="text-sm font-semibold text-brand-900/60">({ids.length} câu · {totalPoints(ids)} điểm)</span>
        </h3>
        {name === "post" && pre.length > 0 && !locked && (
          <button type="button" onClick={() => setPost([...pre, ...post.filter((x) => !pre.includes(x))])} className="text-xs font-bold text-brand-600 hover:underline">
            <Copy className="mr-1 inline h-3.5 w-3.5" />
            Dùng lại bộ câu đầu vào
          </button>
        )}
      </div>
      <p className="mb-2 text-xs text-brand-900/60">{hint}</p>
      {ids.length === 0 ? (
        <p className="rounded-xl border border-dashed border-brand-200 p-3 text-center text-sm text-brand-900/60">Chưa chọn câu nào.</p>
      ) : (
        <ol className="space-y-1.5">
          {ids.map((id, i) => {
            const x = byId.get(id);
            return (
              <li key={id} className="flex items-start gap-2 rounded-xl bg-brand-50/70 px-2 py-1.5 text-sm">
                <span className="mt-0.5 w-5 shrink-0 text-right font-bold text-brand-600">{i + 1}.</span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-brand-950">{x?.text ?? "(câu hỏi đã bị xoá)"}</span>
                  {x && (
                    <span className="text-xs text-brand-900/60">
                      {x.type === "ESSAY" ? "Tự luận" : "Trắc nghiệm"} · {LEVEL_LABEL[x.level]} · {x.points} điểm
                    </span>
                  )}
                </span>
                {!locked && (
                  <span className="flex shrink-0 items-center">
                    <button type="button" aria-label="Đưa lên" onClick={() => move(name, i, -1)} className="rounded p-1 hover:bg-white">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" aria-label="Đưa xuống" onClick={() => move(name, i, 1)} className="rounded p-1 hover:bg-white">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" aria-label="Bỏ câu này" onClick={() => remove(name, id)} className="rounded p-1 text-red-600 hover:bg-white">
                      <X className="h-4 w-4" />
                    </button>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("places", JSON.stringify(sel));
        fd.set("pre", JSON.stringify(pre));
        fd.set("post", JSON.stringify(post));
        startTransition(() => run(fd));
      }}
      className="space-y-6"
    >
      <section className="glass grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <div className="sm:col-span-2">
          <label htmlFor="title" className="label">
            Tên nhiệm vụ *
          </label>
          <input id="title" name="title" required minLength={3} maxLength={160} defaultValue={initial?.title} className="input" placeholder="Ví dụ: Khám phá văn hoá Sa Huỳnh" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="description" className="label">
            Hướng dẫn cho học sinh
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={3000}
            defaultValue={initial?.description}
            className="input resize-y"
            placeholder="Em tham quan các địa điểm, ghi lại 3 hiện vật em ấn tượng nhất…"
          />
        </div>
        <div>
          <label htmlFor="classId" className="label">
            Giao cho lớp *
          </label>
          <select id="classId" name="classId" value={classId} onChange={(e) => setClassId(e.target.value)} disabled={locked} className="input">
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                Lớp {c.name}
              </option>
            ))}
          </select>
          {locked && <input type="hidden" name="classId" value={classId} />}
        </div>
        <div>
          <label htmlFor="dueAt" className="label">
            Hạn nộp (không bắt buộc)
          </label>
          <input id="dueAt" name="dueAt" type="datetime-local" defaultValue={initial?.dueAt} className="input" />
        </div>
        {initial && (
          <label className="flex items-center gap-2 font-semibold text-brand-900">
            <input type="checkbox" name="isOpen" value="1" defaultChecked={initial.isOpen} className="h-4 w-4 accent-brand-600" /> Đang mở cho học sinh làm
          </label>
        )}
      </section>

      <section className="glass space-y-3 p-5 sm:p-6">
        <h2 className="text-lg font-extrabold text-brand-800">
          <MapPin className="mr-1 inline h-5 w-5 text-brand-600" />
          Địa điểm cần tham quan ({sel.length})
        </h2>
        <div className="flex flex-wrap gap-2">
          {places.map((p) => {
            const on = sel.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => togglePlace(p.id)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition",
                  on ? "bg-brand-600 text-white ring-brand-600" : "bg-white/80 text-brand-800 ring-brand-100 hover:bg-white",
                )}
              >
                {p.name}
                {p.has360 && <span className={cn("ml-1 text-xs", on ? "text-gold-400" : "text-brand-500")}>360°</span>}
              </button>
            );
          })}
        </div>
      </section>

      <section className="glass space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-brand-800">Câu hỏi kiểm tra</h2>
          {!locked && (
            <button type="button" onClick={quickPick} className="btn btn-primary btn-sm">
              <Sparkles className="h-4 w-4" /> Tự chọn nhanh 5 + 5 câu
            </button>
          )}
        </div>
        {locked && (
          <p className="rounded-xl bg-gold-300/30 p-3 text-sm font-semibold text-[#6b4e00]">
            Đã có học sinh làm bài nên bộ câu hỏi được giữ nguyên để điểm không bị lệch. Thầy cô vẫn sửa được tên, hướng dẫn, hạn nộp và địa điểm.
          </p>
        )}
        <div className="grid gap-4 lg:grid-cols-2">
          {listBox("pre", pre, "Kiểm tra đầu vào", "Làm trước khi tham quan, chỉ dùng câu trắc nghiệm. Để trống nếu không cần.")}
          {listBox("post", post, "Kiểm tra sau trải nghiệm", "Trắc nghiệm được chấm tự động; tự luận thầy cô chấm (có gợi ý của AI).")}
        </div>

        {!locked && (
          <div className="space-y-3 rounded-2xl bg-white/60 p-4 ring-1 ring-white">
            <h3 className="font-extrabold text-brand-800">Ngân hàng câu hỏi</h3>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ["places", "Theo địa điểm đã chọn"],
                  ["grade", `Lớp ${grade ?? "?"}`],
                  ["all", "Tất cả"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={scope === k}
                  onClick={() => {
                    setScope(k);
                    setLimit(PAGE);
                  }}
                  className={cn("chip px-3 py-1 text-sm", scope === k && "bg-brand-600 text-white")}
                >
                  {label}
                </button>
              ))}
              <select aria-label="Mức độ" value={level} onChange={(e) => setLevel(e.target.value as "" | Level)} className="input w-auto py-1.5 text-sm">
                <option value="">Mọi mức độ</option>
                {Object.entries(LEVEL_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <select aria-label="Loại câu" value={type} onChange={(e) => setType(e.target.value as "" | "MCQ" | "ESSAY")} className="input w-auto py-1.5 text-sm">
                <option value="">Mọi loại</option>
                <option value="MCQ">Trắc nghiệm</option>
                <option value="ESSAY">Tự luận</option>
              </select>
              <label className="relative min-w-48 flex-1">
                <span className="sr-only">Tìm câu hỏi</span>
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo nội dung…" className="input py-1.5 pl-9 text-sm" />
              </label>
            </div>
            {scope === "places" && sel.length === 0 ? (
              <p className="text-sm text-brand-900/70">Chọn địa điểm ở trên để xem câu hỏi gắn với địa điểm đó.</p>
            ) : (
              <>
                <p className="text-xs text-brand-900/60">{filtered.length} câu phù hợp</p>
                <ul className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
                  {filtered.slice(0, limit).map((x) => (
                    <li key={x.id} className="flex flex-wrap items-start gap-2 rounded-xl bg-white/90 p-2.5 text-sm ring-1 ring-brand-50">
                      <span className="min-w-0 flex-1">
                        <span className="text-brand-950">{x.text}</span>
                        <span className="mt-1 flex flex-wrap gap-1">
                          <span className="chip">{x.type === "ESSAY" ? "Tự luận" : "Trắc nghiệm"}</span>
                          <span className="chip">{LEVEL_LABEL[x.level]}</span>
                          {x.grade && <span className="chip">Lớp {x.grade}</span>}
                          {x.placeId && <span className="chip">{placeName.get(x.placeId)}</span>}
                          {x.figure && <span className="chip bg-orange-50 text-orange-700">Cần sách (bảng/hình)</span>}
                        </span>
                      </span>
                      <span className="flex shrink-0 gap-1">
                        {x.type === "MCQ" && (
                          <button
                            type="button"
                            disabled={pre.includes(x.id)}
                            onClick={() => add("pre", x.id)}
                            className="rounded-lg bg-brand-50 px-2 py-1 text-xs font-bold text-brand-700 hover:bg-brand-100 disabled:opacity-40"
                          >
                            <Plus className="inline h-3 w-3" /> Đầu vào
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={post.includes(x.id)}
                          onClick={() => add("post", x.id)}
                          className="rounded-lg bg-orange-50 px-2 py-1 text-xs font-bold text-orange-700 hover:bg-orange-100 disabled:opacity-40"
                        >
                          <Plus className="inline h-3 w-3" /> Bài sau
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
                {filtered.length > limit && (
                  <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="btn btn-ghost btn-sm">
                    Xem thêm {Math.min(PAGE, filtered.length - limit)} câu
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </section>

      <div className="glass sticky bottom-3 z-10 flex flex-wrap items-center gap-3 p-3 pr-24 sm:p-4 sm:pr-28">
        <button className="btn btn-gold btn-shine" disabled={pending}>
          {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />} {initial ? "Lưu thay đổi" : "Giao nhiệm vụ"}
        </button>
        <span className="text-sm text-brand-900/70">
          {sel.length} địa điểm · {pre.length} câu đầu vào · {post.length} câu sau
        </span>
        {state?.error && (
          <p role="alert" className="w-full text-sm font-semibold text-red-600">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
