import { TagMark } from "@/components/layout/Logo";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { PrintButton } from "./PrintButton";

export const metadata: Metadata = { title: "QR สำหรับโต๊ะห้องปกครอง" };

// A one-page poster for the discipline-office desk. The QR opens the found-item
// form with "brought to the office" already chosen. It is a static file in /public,
// built for the live address found-it-pi.vercel.app.
export default async function OfficeQrPage() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-xl space-y-6 text-center print:max-w-none">
      <div className="space-y-6 rounded-3xl border-2 border-brand p-8 print:border-4">
        <p className="flex items-center justify-center gap-2 text-2xl font-semibold text-slate-900"><TagMark className="size-10" />FOUND IT</p>
        <h1 className="text-4xl font-semibold leading-tight text-slate-900">เจอของ?<br />สแกนตรงนี้ก่อนวางของ</h1>
        {/* eslint-disable-next-line @next/next/no-img-element -- plain SVG file; next/image adds nothing here */}
        <img src="/office-qr.svg" alt="QR เปิดฟอร์มแจ้งพบของที่ห้องปกครอง" className="mx-auto size-72 bg-white p-2" />
        <ol className="mx-auto max-w-sm space-y-2 text-left text-lg text-slate-700">
          <li>1. สแกนแล้วเข้าสู่ระบบด้วยอีเมลของคุณ</li>
          <li>2. ถ่ายรูปและกรอกว่าเจอที่ไหน เมื่อไร</li>
          <li>3. วางของไว้กับครู ครูจะกดรับเข้า</li>
        </ol>
        <p className="text-sm text-slate-500">found-it-pi.vercel.app</p>
      </div>
      <PrintButton />
    </div>
  );
}
