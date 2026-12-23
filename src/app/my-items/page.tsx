import type { Metadata } from "next";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { ItemRow } from "@/components/items/ItemCard";
import { requireUser } from "@/lib/auth";
import { getMyItems } from "@/lib/items";
import { closeItem } from "@/app/items/actions";

export const metadata: Metadata = { title: "รายการของฉัน" };

export default async function MyItemsPage() {
  const user = await requireUser("/my-items");
  const rows = await getMyItems(user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-medium tracking-tight text-slate-900">รายการของฉัน</h1>
        </div>
        <Link href="/report" className="btn-primary">แจ้งของ</Link>
      </div>

      {rows.length === 0 ? (
        <div className="border-y border-slate-200 py-8 text-slate-600">
          คุณยังไม่ได้แจ้งของ <Link href="/report" className="font-medium text-accent underline underline-offset-4">แจ้งของชิ้นแรก</Link>
        </div>
      ) : (
        <ul className="rows">
          {rows.map(({ item, pendingClaims }) => (
            <ItemRow key={item.id} item={item} note={pendingClaims > 0 && <span className="text-slate-900">มีคนขอรับ {pendingClaims} คน</span>}>
              {item.status === "active" && (
                <div className="flex gap-2">
                  <Link href={`/items/${item.id}/edit`} className="btn-secondary min-h-11"><Pencil className="size-4" aria-hidden />แก้ไข</Link>
                  <form action={closeItem}>
                    <input type="hidden" name="id" value={item.id} />
                    <button className="btn-secondary min-h-11">ปิดรายงาน</button>
                  </form>
                </div>
              )}
            </ItemRow>
          ))}
        </ul>
      )}
    </div>
  );
}
