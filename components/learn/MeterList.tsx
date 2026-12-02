import { fmtPercent } from "@/lib/utils";

export type Meter = { label: string; percent: number | null; detail: string };

/** Danh sách thanh tỉ lệ (một chuỗi số liệu, có nhãn giá trị nên không cần chú giải) */
export function MeterList({ rows, empty }: { rows: Meter[]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-brand-900/70">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${fmtPercent(r.percent)} (${r.detail})`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="font-semibold text-brand-900">{r.label}</span>
            <span className="shrink-0 tabular-nums text-brand-900/80">
              <strong className="text-brand-950">{fmtPercent(r.percent)}</strong> · {r.detail}
            </span>
          </div>
          <div
            className="h-2.5 overflow-hidden rounded-full bg-[#e3ebf8]"
            role="meter"
            aria-label={r.label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(r.percent ?? 0)}
          >
            <div className="h-full rounded-full bg-[#257de0]" style={{ width: `${Math.max(0, Math.min(100, r.percent ?? 0))}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
