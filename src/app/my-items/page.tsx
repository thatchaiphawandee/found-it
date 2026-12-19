import type { Metadata } from "next";
import Link from "next/link";
import { Archive, Pencil, Plus } from "lucide-react";
import { ItemCard } from "@/components/items/ItemCard";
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
          <h1 className="text-4xl font-semibold tracking-tight text-slate-900">รายการของฉัน</h1>
          <p className="mt-1 text-slate-600">รายงานทั้งหมดที่คุณแจ้งไว้</p>
        </div>
        <Link href="/report" className="btn-primary"><Plus className="size-4" aria-hidden />แจ้งของ</Link>
      </div>

      {rows.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-600">
          คุณยังไม่ได้แจ้งของ <Link href="/report" className="font-medium text-accent hover:underline">แจ้งของชิ้นแรก</Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map(({ item, pendingClaims }) => (
            <div key={item.id} className="flex flex-col gap-2">
              <ItemCard item={item} badge={pendingClaims > 0 && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">คำขอใหม่ {pendingClaims}</span>
              )} />
              {item.status === "active" && (
                <div className="flex gap-2">
                  <Link href={`/items/${item.id}/edit`} className="btn-secondary flex-1"><Pencil className="size-4" aria-hidden />แก้ไข</Link>
                  <form action={closeItem} className="flex-1">
                    <input type="hidden" name="id" value={item.id} />
                    <button className="btn-secondary w-full"><Archive className="size-4" aria-hidden />ปิดรายงาน</button>
                  </form>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
