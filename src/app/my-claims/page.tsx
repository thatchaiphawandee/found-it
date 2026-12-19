import type { Metadata } from "next";
import Link from "next/link";
import { ClaimBadge, ItemImage } from "@/components/items/ItemCard";
import { requireUser } from "@/lib/auth";
import { th } from "@/lib/constants";
import { getMyClaims } from "@/lib/items";
import type { ClaimStatus, MyClaim } from "@/types/database";

export const metadata: Metadata = { title: "คำขอของฉัน" };

const GROUPS: { status: ClaimStatus; title: string }[] = [
  { status: "approved", title: "อนุมัติแล้ว ไปรับของได้" },
  { status: "pending", title: "รอตรวจสอบ" },
  { status: "returned", title: "ได้รับของคืนแล้ว" },
  { status: "rejected", title: "ไม่ผ่าน" },
];

export default async function MyClaimsPage() {
  await requireUser("/my-claims");
  const claims = await getMyClaims();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">คำขอของฉัน</h1>
        <p className="mt-1 text-slate-600">ติดตามสถานะคำขอรับของที่คุณส่งไป</p>
      </div>

      {claims.length === 0 && (
        <div className="card p-8 text-center text-sm text-slate-600">
          ยังไม่มีคำขอ ถ้าเจอของของคุณใน <Link href="/explore?type=found" className="font-medium text-accent hover:underline">รายการของที่พบ</Link> กด “นี่คือของของฉัน” ได้เลย
        </div>
      )}

      {GROUPS.map(({ status, title }) => {
        const list = claims.filter((c) => c.status === status);
        if (list.length === 0) return null;
        return (
          <section key={status} className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">{title} ({list.length})</h2>
            <ul className="space-y-3">{list.map((c) => <ClaimRow key={c.id} claim={c} />)}</ul>
          </section>
        );
      })}
    </div>
  );
}

function ClaimRow({ claim: c }: { claim: MyClaim }) {
  return (
    <li className="card flex gap-4 p-4">
      <ItemImage item={{ image_url: c.item_image_url, title: c.item_title }} className="size-20 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/items/${c.item_id}`} className="font-medium text-slate-900 hover:text-accent">{c.item_title}</Link>
          <ClaimBadge status={c.status} />
        </div>
        <p className="text-xs text-slate-500">{th(c.item_location)} · ส่งเมื่อ {new Date(c.created_at).toLocaleDateString("th-TH", { dateStyle: "medium" })}</p>
        {c.status === "rejected" && !c.verified && <p className="text-sm text-slate-600">ตอบคำถามยืนยันไม่ถูกต้อง</p>}
        {c.status === "approved" && c.pickup_code && (
          <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
            <p>ไปรับที่<b>ห้องปกครอง</b> แสดงรหัสนี้กับบัตรนักเรียน</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-[0.2em]" aria-label={`รหัสรับของ ${c.pickup_code.split("").join(" ")}`}>{c.pickup_code}</p>
          </div>
        )}
        {c.status === "approved" && c.finder_email && (
          <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
            ติดต่อ {c.finder_name || "ผู้พบ"} เพื่อนัดรับของที่ <a href={`mailto:${c.finder_email}`} className="font-medium underline">{c.finder_email}</a>
            {" "}นัดเจอในที่สาธารณะในโรงเรียน เช่น ห้องธุรการ
          </p>
        )}
      </div>
    </li>
  );
}
