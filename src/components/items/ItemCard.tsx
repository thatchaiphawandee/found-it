import Link from "next/link";
import {
  Backpack, BookOpen, CalendarDays, Dumbbell, Headphones, IdCard, KeyRound, MapPin, Milk, Package,
  PencilRuler, Shirt, Smartphone, Wallet, Watch, type LucideIcon,
} from "lucide-react";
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

const CATEGORY_ICON: Record<string, LucideIcon> = {
  Bottle: Milk, Wallet, Phone: Smartphone, Electronics: Headphones, Keys: KeyRound, Bag: Backpack,
  Clothing: Shirt, Stationery: PencilRuler, Book: BookOpen, "ID card": IdCard, Accessories: Watch,
  "Sports gear": Dumbbell,
};

// No photo: the item's category drawn large on its type's tint, so the card still says what it is.
export function ItemImage({ item, className }: { item: Pick<Item, "image_url" | "title"> & Partial<Pick<Item, "category" | "type">>; className: string }) {
  if (!item.image_url) {
    const Icon = (item.category && CATEGORY_ICON[item.category]) || Package;
    const lost = item.type === "lost";
    return (
      <div className={`flex items-center justify-center ${lost ? "bg-pink-50 text-brand" : "bg-sky-50 text-accent"} ${className}`}>
        <span className="grid size-[44%] max-h-24 max-w-24 min-h-12 min-w-12 place-items-center rounded-full bg-surface shadow-md">
          <Icon className="size-1/2" strokeWidth={1.6} aria-hidden />
        </span>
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

// A short code printed on the tag, from the item's id. Only for recognising a card at a glance.
export const tagNo = (id: string) => `#${id.replace(/-/g, "").slice(-4).toUpperCase()}`;

// Each report is a luggage tag: a punched hole, the picture, a perforation, then the details.
export function ItemCard({ item, badge }: { item: Item; badge?: React.ReactNode }) {
  const lost = item.type === "lost";
  return (
    <Link
      href={`/items/${item.id}`}
      className="card group relative flex overflow-hidden transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-accent sm:flex-col"
    >
      <span className={`absolute inset-x-0 top-0 z-10 h-1 ${lost ? "bg-school-pink" : "bg-school-blue"}`} aria-hidden />
      <div className="relative w-28 shrink-0 p-2 sm:w-full sm:pb-3">
        <span className="tag-hole absolute left-1/2 top-3 z-10 hidden -translate-x-1/2 sm:block" aria-hidden />
        <div className="h-full overflow-hidden rounded-[10px] sm:aspect-[4/3] sm:h-auto">
          <ItemImage item={item} className="size-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100" />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 pl-1 sm:tag-tear sm:gap-2 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <TypeBadge type={item.type} />
            {item.status !== "active" ? <StatusBadge status={item.status} /> : <CustodyBadge custody={item.custody} />}
            {badge}
          </div>
          <span className="hidden font-mono text-xs tracking-wider text-slate-400 sm:inline">{tagNo(item.id)}</span>
        </div>
        <h3 className="text-base font-semibold text-slate-900 transition-colors group-hover:text-brand">{item.title}</h3>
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
  if (items.length === 0) return <div className="rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">{empty}</div>;
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
      {items.map((item) => <ItemCard key={item.id} item={item} />)}
    </div>
  );
}
