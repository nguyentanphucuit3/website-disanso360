"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { ImagePlus, Loader2, Save, X } from "lucide-react";
import type { FormState } from "@/app/actions/auth";
import { PLACE_KINDS, SUBJECTS } from "@/lib/constants";
import { submitKeep } from "@/lib/form-submit";
import { uploadImage } from "./upload";

export type PlaceFormValues = {
  name: string;
  slug: string;
  kind: string;
  subjects: string[];
  grades: number[];
  area: string;
  address: string;
  lat: number | null;
  lng: number | null;
  summary: string;
  description: string;
  narration: string;
  coverImage: string;
  videoUrl: string;
  status: "DRAFT" | "PUBLISHED";
  featured: boolean;
  order: number;
};

export const EMPTY_PLACE: PlaceFormValues = {
  name: "",
  slug: "",
  kind: "di-tich-lich-su",
  subjects: ["lich-su", "gddp"],
  grades: [6, 7, 8, 9],
  area: "",
  address: "",
  lat: null,
  lng: null,
  summary: "",
  description: "",
  narration: "",
  coverImage: "",
  videoUrl: "",
  status: "DRAFT",
  featured: false,
  order: 0,
};

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-brand-900/60">{hint}</p>}
    </div>
  );
}

export function PlaceForm({ values, action, isNew }: { values: PlaceFormValues; action: (s: FormState, fd: FormData) => Promise<FormState>; isNew: boolean }) {
  const [state, run, pending] = useActionState(action, undefined);
  const [cover, setCover] = useState(values.coverImage);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  async function onCover(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setUploadError("");
    try {
      setCover((await uploadImage(file, "photo", "anh-bia")).url);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Tải ảnh thất bại.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={submitKeep(run)} className="glass space-y-5 p-5 sm:p-6">
      <h2 className="text-lg font-extrabold text-brand-800">{isNew ? "Thông tin địa điểm mới" : "Thông tin địa điểm"}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Field id="name" label="Tên địa điểm">
          <input id="name" name="name" required minLength={3} maxLength={160} defaultValue={values.name} className="input" />
        </Field>
        <Field id="slug" label="Đường dẫn (để trống: tự tạo từ tên)" hint="Chữ không dấu, nối bằng gạch ngang, ví dụ: thanh-co-chau-sa">
          <input id="slug" name="slug" maxLength={80} defaultValue={values.slug} className="input font-mono text-sm" />
        </Field>
        <Field id="kind" label="Loại di sản">
          <select id="kind" name="kind" defaultValue={values.kind} className="input">
            {Object.entries(PLACE_KINDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field id="area" label="Khu vực (huyện/xã/phường)">
          <input id="area" name="area" maxLength={120} defaultValue={values.area} className="input" />
        </Field>
        <fieldset>
          <legend className="label">Môn học liên quan</legend>
          <div className="flex flex-wrap gap-3">
            {Object.entries(SUBJECTS).map(([k, v]) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="subjects" value={k} defaultChecked={values.subjects.includes(k)} className="h-4 w-4 accent-brand-600" />
                {v}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label">Dùng cho khối lớp</legend>
          <div className="flex flex-wrap gap-3">
            {[6, 7, 8, 9].map((g) => (
              <label key={g} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="grades" value={g} defaultChecked={values.grades.includes(g)} className="h-4 w-4 accent-brand-600" />
                Lớp {g}
              </label>
            ))}
          </div>
        </fieldset>
        <Field id="address" label="Địa chỉ">
          <input id="address" name="address" maxLength={240} defaultValue={values.address} className="input" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id="lat" label="Vĩ độ" hint="Lấy từ Google Maps: nhấp chuột phải vào vị trí">
            <input id="lat" name="lat" inputMode="decimal" defaultValue={values.lat ?? ""} placeholder="15.12" className="input" />
          </Field>
          <Field id="lng" label="Kinh độ">
            <input id="lng" name="lng" inputMode="decimal" defaultValue={values.lng ?? ""} placeholder="108.80" className="input" />
          </Field>
        </div>
      </div>

      <Field id="summary" label="Tóm tắt (hiện trên thẻ địa điểm, 1–2 câu)">
        <textarea id="summary" name="summary" required minLength={10} maxLength={400} rows={2} defaultValue={values.summary} className="input" />
      </Field>
      <Field id="description" label="Nội dung giới thiệu" hint="Các đoạn cách nhau một dòng trống. Nội dung này cũng được Trợ lý AI dùng để trả lời học sinh.">
        <textarea id="description" name="description" required minLength={20} maxLength={20000} rows={10} defaultValue={values.description} className="input" />
      </Field>
      <Field id="narration" label="Lời thuyết minh (đọc bằng giọng nói khi tham quan)">
        <textarea id="narration" name="narration" maxLength={5000} rows={4} defaultValue={values.narration} className="input" />
      </Field>

      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <div>
          <p className="label">Ảnh bìa</p>
          <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-brand-100 ring-1 ring-brand-100">
            {cover ? <Image src={cover} alt="Ảnh bìa địa điểm" fill sizes="220px" className="object-cover" /> : <span className="grid h-full place-items-center text-xs text-brand-900/55">Chưa có ảnh</span>}
          </div>
          <input type="hidden" name="coverImage" value={cover} />
          <div className="mt-2 flex flex-wrap gap-2">
            <label className="btn btn-ghost btn-sm cursor-pointer">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} {cover ? "Đổi ảnh" : "Tải ảnh"}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => void onCover(e.target.files?.[0])} disabled={uploading} />
            </label>
            {cover && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCover("")}>
                <X className="h-4 w-4" /> Bỏ ảnh
              </button>
            )}
          </div>
          {uploadError && <p className="mt-1 text-xs font-semibold text-red-600">{uploadError}</p>}
        </div>
        <div className="grid content-start gap-4 sm:grid-cols-2">
          <Field id="videoUrl" label="Video giới thiệu (đường dẫn .mp4, không bắt buộc)">
            <input id="videoUrl" name="videoUrl" type="url" maxLength={500} defaultValue={values.videoUrl} className="input" />
          </Field>
          <Field id="status" label="Trạng thái">
            <select id="status" name="status" defaultValue={values.status} className="input">
              <option value="PUBLISHED">Hiển thị cho mọi người</option>
              <option value="DRAFT">Bản nháp (chỉ quản trị thấy)</option>
            </select>
          </Field>
          <Field id="order" label="Thứ tự hiển thị (số nhỏ đứng trước)">
            <input id="order" name="order" type="number" min={0} max={999} defaultValue={values.order} className="input" />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
            <input type="checkbox" name="featured" value="1" defaultChecked={values.featured} className="h-4 w-4 accent-brand-600" />
            Nổi bật ở trang chủ
          </label>
        </div>
      </div>

      <div className="glass sticky bottom-3 z-10 flex flex-wrap items-center gap-3 p-3 pr-24 sm:pr-28">
        <button className="btn btn-primary" disabled={pending || uploading}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {isNew ? "Tạo địa điểm" : "Lưu thay đổi"}
        </button>
        {state?.error && (
          <p role="alert" className="text-sm font-semibold text-red-600">
            {state.error}
          </p>
        )}
        {state?.ok && (
          <p role="status" className="text-sm font-semibold text-green-700">
            {state.ok}
          </p>
        )}
      </div>
    </form>
  );
}
