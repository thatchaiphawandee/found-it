import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-start gap-4 py-16">
      <h1 className="text-4xl font-semibold text-slate-900">ไม่พบหน้าที่คุณต้องการ</h1>
      <p className="text-slate-600">หน้านี้อาจถูกลบไปแล้ว หรือลิงก์ไม่ถูกต้อง</p>
      <Link href="/explore" className="btn-primary">ไปหน้าค้นหาของ</Link>
    </div>
  );
}
