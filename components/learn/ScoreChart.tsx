"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtScore } from "@/lib/utils";

export type ScoreRow = { name: string; pre: number | null; post: number | null; pending?: boolean };

// Màu theo bảng phân loại đã kiểm tra mù màu: xanh = trước, cam = sau
const PRE = "#257de0";
const POST = "#f47230";
const INK = "#0f2d5c";
const INK_2 = "#55607a";

function Tip({ active, payload, label }: { active?: boolean; payload?: { payload: ScoreRow }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="rounded-xl bg-white px-3 py-2 text-sm shadow-lg ring-1 ring-brand-100">
      <p className="mb-1 max-w-56 font-bold text-brand-900">{label}</p>
      <p className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: PRE }} /> Trước trải nghiệm: <strong>{fmtScore(r.pre)}</strong>
      </p>
      <p className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: POST }} /> Sau trải nghiệm:{" "}
        <strong>{r.pending ? "chờ chấm" : fmtScore(r.post)}</strong>
      </p>
    </div>
  );
}

/** Điểm trước – sau từng nhiệm vụ (thang 10), một trục duy nhất */
export function ScoreChart({ rows, height = 280 }: { rows: ScoreRow[]; height?: number }) {
  return (
    <div style={{ height }} role="img" aria-label="Biểu đồ điểm trước và sau trải nghiệm theo nhiệm vụ">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 22, right: 8, left: -18, bottom: 0 }} barGap={2} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="#dfe7f5" />
          <XAxis
            dataKey="name"
            tick={{ fill: INK_2, fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "#c7d3ea" }}
            interval={0}
            tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)}
          />
          <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={{ fill: INK_2, fontSize: 12 }} tickLine={false} axisLine={false} />
          <Tooltip content={<Tip />} cursor={{ fill: "rgba(37,125,224,0.08)" }} />
          <Legend
            verticalAlign="top"
            align="right"
            height={28}
            iconType="square"
            itemSorter={(item) => (item.dataKey === "pre" ? 0 : 1)}
            formatter={(v: string) => <span style={{ color: INK, fontWeight: 600, fontSize: 13 }}>{v}</span>}
          />
          <Bar dataKey="pre" name="Trước trải nghiệm" fill={PRE} maxBarSize={24} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="pre" position="top" formatter={(v: unknown) => (typeof v === "number" ? fmtScore(v) : "")} fill={INK} fontSize={12} />
          </Bar>
          <Bar dataKey="post" name="Sau trải nghiệm" fill={POST} maxBarSize={24} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="post" position="top" formatter={(v: unknown) => (typeof v === "number" ? fmtScore(v) : "")} fill={INK} fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
