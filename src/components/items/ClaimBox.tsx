"use client";

import { useActionState } from "react";
import { ShieldCheck } from "lucide-react";
import { submitClaim } from "@/app/items/actions";

// "This is my item": answer the finder's private question. The answer goes to the
// server, which compares it with the stored hash; the browser never sees the real answer.
export function ClaimBox({ itemId, question, attemptsLeft }: { itemId: string; question: string; attemptsLeft: number }) {
  const [state, action, pending] = useActionState(submitClaim, undefined);

  if (state?.message) {
    return <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{state.message}</p>;
  }

  return (
    <form action={action} className="space-y-4 rounded-xl border border-sky-200 bg-sky-50 p-4">
      <input type="hidden" name="item_id" value={itemId} />
      <h2 className="flex items-center gap-2 font-semibold text-brand">
        <ShieldCheck className="size-5" aria-hidden /> นี่คือของของฉัน
      </h2>
      <p className="text-sm text-slate-700">ตอบคำถามที่ผู้พบตั้งไว้ ถ้าตอบถูก ผู้พบจะได้รับคำขอของคุณเพื่อตรวจสอบ</p>
      <div>
        <label htmlFor="answer" className="label">คำถาม: {question}</label>
        <input id="answer" name="answer" className="input" required maxLength={100} autoComplete="off" />
      </div>
      <div>
        <label htmlFor="message" className="label">ข้อความถึงผู้พบ <span className="font-normal text-slate-500">(ไม่บังคับ)</span></label>
        <textarea id="message" name="message" rows={2} maxLength={500} className="input" placeholder="รายละเอียดอื่นที่ช่วยยืนยัน เช่น ตำหนิหรือของที่อยู่ข้างใน" />
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {/* attemptsLeft comes from the server and refreshes after each try */}
      <p className="text-xs text-slate-500">ตอบได้อีก {attemptsLeft} ครั้ง (สูงสุด 3 ครั้งต่อของหนึ่งชิ้น)</p>
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "กำลังตรวจสอบ…" : "ส่งคำขอรับของ"}
      </button>
    </form>
  );
}
