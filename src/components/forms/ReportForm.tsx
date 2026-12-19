"use client";

import { useActionState, useState } from "react";
import { Landmark, LockKeyhole } from "lucide-react";
import { updateReport } from "@/app/items/actions";
import { createReport } from "@/app/report/actions";
import { CATEGORIES, COLORS, LOCATIONS, th } from "@/lib/constants";
import { MAX_UPLOAD, shrinkImage } from "@/lib/shrink-image";
import type { Item } from "@/types/database";

// One form for both new reports and edits. When editing, the type is fixed and the
// verification question is not shown: it was set once and stays private.
export function ReportForm({ defaultType, today, item, atOffice = false }: { defaultType: "lost" | "found"; today: string; item?: Item; atOffice?: boolean }) {
  const [state, action, pending] = useActionState(item ? updateReport : createReport, undefined);
  const [type, setType] = useState(item?.type ?? defaultType);
  const [photo, setPhoto] = useState<{ busy: boolean; note?: string; error?: string }>({ busy: false });

  // Swap the chosen photo for a smaller copy before the form is sent.
  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return setPhoto({ busy: false });
    setPhoto({ busy: true });
    let out = file;
    try { out = await shrinkImage(file); } catch { /* a format the browser cannot read: send as is */ }
    if (out.size > MAX_UPLOAD) {
      input.value = "";
      return setPhoto({ busy: false, error: "รูปใหญ่เกินไป ลองถ่ายใหม่หรือเลือกรูปอื่น" });
    }
    const dt = new DataTransfer();
    dt.items.add(out);
    input.files = dt.files;
    setPhoto({ busy: false, note: `พร้อมส่ง ${Math.max(1, Math.round(out.size / 1024))} KB` });
  };

  return (
    <form action={action} className="card space-y-6 p-6 sm:p-8">
      {item ? (
        <>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="type" value={item.type} />
        </>
      ) : (
        <fieldset>
          <legend className="label">เกิดอะไรขึ้น?</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["lost", "found"] as const).map((t) => (
              <label key={t} className={`cursor-pointer rounded-lg border px-4 py-3 text-center text-sm font-semibold transition-colors duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${type === t ? (t === "found" ? "border-blue bg-blue text-white shadow-md" : "border-brand bg-brand text-white shadow-md") : "border-slate-200 bg-surface text-slate-700 hover:bg-slate-50"}`}>
                <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
                {t === "lost" ? "ฉันทำของหาย" : "ฉันพบของ"}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="title" className="label">ชื่อของ</label>
          <input id="title" name="title" defaultValue={item?.title} className="input" required minLength={3} maxLength={100} placeholder="กระบอกน้ำสีกรมท่า" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="description" className="label">รายละเอียด <span className="font-normal text-slate-500">(ไม่บังคับ)</span></label>
          <textarea id="description" name="description" defaultValue={item?.description} rows={3} maxLength={1000} className="input"
            placeholder={type === "found" ? "อธิบายลักษณะของ แต่เก็บรายละเอียดหนึ่งอย่างไว้ใช้เป็นคำถามยืนยัน" : "ยี่ห้อ สติกเกอร์ รอยขีดข่วน อะไรก็ได้ที่ช่วยให้จำได้"} />
        </div>
        <Picker name="category" label="ประเภทของ" options={CATEGORIES} value={item?.category} />
        <Picker name="color" label="สีหลัก" options={COLORS} value={item?.color} />
        <Picker name="location" label={type === "lost" ? "หายที่ไหน" : "พบที่ไหน"} options={LOCATIONS} value={item?.location} />
        <div>
          <label htmlFor="event_date" className="label">{type === "lost" ? "วันที่หาย" : "วันที่พบ"}</label>
          <input id="event_date" name="event_date" type="date" max={today} defaultValue={item?.event_date ?? today} className="input" required />
        </div>
        {!item && (
          <div className="sm:col-span-2">
            <label htmlFor="image" className="label">รูปภาพ <span className="font-normal text-slate-500">(ไม่บังคับ JPG, PNG หรือ WebP ไม่เกิน 5 MB)</span></label>
            <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" className="input file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-sm file:font-medium" onChange={onPhoto} aria-describedby="image-status" />
            <p id="image-status" aria-live="polite" className={`mt-1 text-xs ${photo.error ? "text-red-700" : "text-slate-500"}`}>
              {photo.busy ? "กำลังย่อรูป…" : photo.error ?? photo.note ?? ""}
            </p>
          </div>
        )}
      </div>

      {type === "found" && !item && (
        <p className="flex gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
          <Landmark className="size-5 shrink-0" aria-hidden />
          {atOffice
            ? "วางของไว้กับครูห้องปกครองหลังส่งฟอร์มนี้ ครูจะกดรับของเข้า"
            : "ของที่เจอทุกชิ้นส่งคืนผ่านห้องปกครอง นำของไปส่งที่ห้องปกครองแล้วกรอกฟอร์มนี้ ครูจะกดรับของเข้า"}
        </p>
      )}

      {type === "found" && !item && (
        <fieldset className="space-y-4 rounded-xl border border-sky-200 bg-sky-50 p-4">
          <legend className="flex items-center gap-2 px-1 text-sm font-semibold text-brand">
            <LockKeyhole className="size-4" aria-hidden /> คำถามยืนยันความเป็นเจ้าของ
          </legend>
          <p className="text-sm text-slate-700">
            ตั้งคำถามที่มีแต่เจ้าของตัวจริงตอบได้ คนที่ขอรับของต้องตอบคำถามนี้ ครูห้องปกครองจะเทียบคำตอบก่อนคืนของ
            คำตอบจะเห็นแค่ครู นักเรียนคนอื่นไม่เห็น
          </p>
          <div className="text-sm text-slate-700">
            <p className="font-medium">ถามสิ่งที่ตอบได้คำเดียวชัดๆ</p>
            <ul className="mt-1 space-y-0.5">
              <li>✓ ชื่อที่เขียนไว้บนของ, สติกเกอร์เป็นรูปอะไร, ข้างในมีอะไร</li>
              <li>✗ สีอะไร (แต่ละคนเรียกสีต่างกัน), ยี่ห้ออะไร (เห็นได้จากรูป)</li>
            </ul>
          </div>
          <div>
            <label htmlFor="secret_question" className="label">คำถาม</label>
            <input id="secret_question" name="secret_question" className="input" required minLength={5} maxLength={200} placeholder="บนฝามีสติกเกอร์รูปอะไร?" />
          </div>
          <div>
            <label htmlFor="secret_answer" className="label">คำตอบ</label>
            <input id="secret_answer" name="secret_answer" className="input" required maxLength={100} autoComplete="off" placeholder="หมาจิ้งจอกสีแดง" />
          </div>
        </fieldset>
      )}

      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button type="submit" className={`${type === "found" ? "btn-blue" : "btn-primary"} w-full sm:w-auto`} disabled={pending || photo.busy}>
        {pending ? "กำลังบันทึก…" : item ? "บันทึกการแก้ไข" : "ส่งรายงาน"}
      </button>
    </form>
  );
}

function Picker({ name, label, options, value }: { name: string; label: string; options: readonly string[]; value?: string }) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <select id={name} name={name} className="input" required defaultValue={value ?? ""}>
        <option value="" disabled>เลือก…</option>
        {options.map((o) => <option key={o} value={o}>{th(o)}</option>)}
      </select>
    </div>
  );
}
