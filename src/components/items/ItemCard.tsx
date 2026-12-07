import Link from "next/link";
import { CalendarDays, ImageOff, MapPin } from "lucide-react";
import { th } from "@/lib/constants";
import type { ClaimStatus, Custody, Item, ItemStatus, ItemType } from "@/types/database";

export function TypeBadge({ type }: { type: ItemType }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${type === "lost" ? "bg-pink-100 text-pink-900" : "bg-sky-100 text-sky-900"}`}>
      {type === "lost" ? "ของหาย" : "พบของ"}
    </span>
  );
}

const STATUS_LABEL: Record<ItemStatus, string> = {
  active: "เปิดอยู่", pending: "รอส่งคืน", returned: "คืนเจ้าของแล้ว", closed: "ปิดแล้ว",
};

export function StatusBadge({ status }: { status: ItemStatus }) {
  return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">{STATUS_LABEL[status]}</span>;
}

// Where a found item is. Finder-kept items show nothing extra.
export function CustodyBadge({ custody }: { custody: Custody }) {
  if (custody === "finder") return null;
  return custody === "office"
    ? <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">อยู่ที่ห้องปกครอง</span>
    : <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">รอครูยืนยัน</span>;
}

const CLAIM_LABEL: Record<ClaimStatus, { text: string; className: string }> = {
  pending: { text: "รอตรวจสอบ", className: "bg-amber-100 text-amber-900" },
  approved: { text: "อนุมัติแล้ว", className: "bg-sky-100 text-sky-900" },
  rejected: { text: "ไม่ผ่าน", className: "bg-slate-100 text-slate-700" },
  returned: { text: "ได้รับของคืนแล้ว", className: "bg-emerald-100 text-emerald-900" },
};

export function ClaimBadge({ status }: { status: ClaimStatus }) {
  const s = CLAIM_LABEL[status];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.className}`}>{s.text}</span>;
}

export function ItemImage({ item, className }: { item: Pick<Item, "image_url" | "title">; className: string }) {
  if (!item.image_url) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 text-slate-400 ${className}`}>
        <ImageOff className="size-8" aria-hidden />
      </div>
    );
  }
  // Plain <img>: Supabase Storage already serves sized files, and next/image would
  // need the project hostname hard-coded in next.config.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={item.image_url} alt={item.title} loading="lazy" className={`object-cover ${className}`} />;
}

// Thai calendar (พ.ศ.), e.g. 5 ธ.ค. 2569
export const formatDate = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });

export function ItemCard({ item, badge }: { item: Item; badge?: React.ReactNode }) {
  return (
    <Link href={`/items/${item.id}`} className="card group flex overflow-hidden sm:flex-col transition-[box-shadow,transform] duration-200 hover:shadow-md active:scale-[0.99] motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-accent">
      <ItemImage item={item} className="w-24 shrink-0 self-stretch sm:aspect-[4/3] sm:w-full sm:self-auto" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 sm:gap-2 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <TypeBadge type={item.type} />
          {item.status !== "active" ? <StatusBadge status={item.status} /> : <CustodyBadge custody={item.custody} />}
          {badge}
        </div>
        <h3 className="font-semibold text-slate-900 group-hover:text-accent">{item.title}</h3>
        <p className="text-sm text-slate-600">{th(item.category)} · {th(item.color)}</p>
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-slate-500 sm:pt-2">
          <span className="flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{th(item.location)}</span>
          <span className="flex items-center gap-1"><CalendarDays className="size-3.5" aria-hidden />{formatDate(item.event_date)}</span>
        </div>
      </div>
    </Link>
  );
}

export function ItemGrid({ items, empty }: { items: Item[]; empty: React.ReactNode }) {
  if (items.length === 0) return <div className="card p-8 text-center text-sm text-slate-600">{empty}</div>;
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      {items.map((item) => <ItemCard key={item.id} item={item} />)}
    </div>
  );
}
