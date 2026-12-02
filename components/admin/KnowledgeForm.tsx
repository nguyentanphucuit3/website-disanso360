"use client";

import { Save } from "lucide-react";
import type { FormState } from "@/app/actions/auth";
import { ActionForm } from "@/components/site/ActionForm";

type Values = { title: string; text: string; source: string; grade: number | null; placeId: string | null };

export function KnowledgeForm({ values, places, action }: { values: Values; places: { id: string; name: string }[]; action: (s: FormState, fd: FormData) => Promise<FormState> }) {
  return (
    <ActionForm action={action} submitLabel={<><Save className="h-4 w-4" /> Lưu</>} className="glass space-y-4 p-5 sm:p-6">
      <div>
        <label htmlFor="k-title" className="label">
          Tiêu đề
        </label>
        <input id="k-title" name="title" required minLength={3} maxLength={200} defaultValue={values.title} className="input" />
      </div>
      <div>
        <label htmlFor="k-text" className="label">
          Nội dung
        </label>
        <textarea id="k-text" name="text" required minLength={20} maxLength={8000} rows={12} defaultValue={values.text} className="input" />
        <p className="mt-1 text-xs text-brand-900/60">Viết đúng kiến thức sách giáo khoa, câu ngắn, dễ hiểu với học sinh THCS.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="k-place" className="label">
            Gắn với địa điểm
          </label>
          <select id="k-place" name="placeId" defaultValue={values.placeId ?? ""} className="input">
            <option value="">— Không —</option>
            {places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="k-grade" className="label">
            Lớp
          </label>
          <select id="k-grade" name="grade" defaultValue={values.grade ?? ""} className="input">
            <option value="">— Mọi lớp —</option>
            {[6, 7, 8, 9].map((g) => (
              <option key={g} value={g}>
                Lớp {g}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="k-source" className="label">
            Nguồn
          </label>
          <input id="k-source" name="source" maxLength={240} defaultValue={values.source} placeholder="vd: GDĐP Quảng Ngãi 7, tr. 12" className="input" />
        </div>
      </div>
    </ActionForm>
  );
}
