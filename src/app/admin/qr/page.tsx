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
      <div className="space-y-8 rounded-lg border border-slate-200 bg-surface pb-10 [print-color-adjust:exact] print:border-0">
        <h1 className="px-6 pt-12 text-5xl font-medium leading-tight text-slate-900"><span className="text-school-pink">เจอของ?</span><br /><span className="text-school-blue">สแกนตรงนี้ก่อนวางของ</span></h1>
        {/* eslint-disable-next-line @next/next/no-img-element -- plain SVG file; next/image adds nothing here */}
        <img src="/office-qr.svg" alt="QR เปิดฟอร์มแจ้งพบของที่ห้องปกครอง" className="mx-auto size-72 bg-white p-2" />
        <ol className="mx-auto max-w-sm space-y-2 px-4 text-left text-lg text-slate-700">
          <li>1. สแกนแล้วเข้าสู่ระบบด้วยอีเมลของคุณ</li>
          <li>2. ถ่ายรูปและกรอกว่าเจอที่ไหน เมื่อไร</li>
          <li>3. วางของไว้กับครู ครูจะกดรับเข้า</li>
        </ol>
        <p className="flex items-center justify-center gap-2 text-slate-700"><TagMark className="size-7" />FOUND IT found-it-pi.vercel.app</p>
      </div>
      <PrintButton />
    </div>
  );
}
