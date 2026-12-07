"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";

// Shown when a page crashes unexpectedly. No technical details reach the user;
// Next.js logs the real error on the server.
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card mx-auto flex max-w-lg flex-col items-center gap-4 p-10 text-center">
      <TriangleAlert className="size-10 text-amber-500" aria-hidden />
      <h1 className="text-2xl font-semibold text-slate-900">เกิดข้อผิดพลาด</h1>
      <p className="text-slate-600">ระบบขัดข้องชั่วคราว ลองใหม่อีกครั้ง หากยังไม่ได้ กรุณาติดต่อผู้ดูแลระบบ</p>
      <button onClick={reset} className="btn-primary"><RotateCcw className="size-4" aria-hidden />ลองใหม่</button>
    </div>
  );
}
