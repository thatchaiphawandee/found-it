import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="card mx-auto flex max-w-lg flex-col items-center gap-4 p-10 text-center">
      <SearchX className="size-10 text-accent" aria-hidden />
      <h1 className="text-2xl font-semibold text-slate-900">ไม่พบหน้าที่คุณต้องการ</h1>
      <p className="text-slate-600">หน้านี้อาจถูกลบไปแล้ว หรือลิงก์ไม่ถูกต้อง</p>
      <Link href="/explore" className="btn-primary">ไปหน้าค้นหาของ</Link>
    </div>
  );
}
