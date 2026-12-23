import Link from "next/link";
import {
  Backpack, BookOpen, Dumbbell, Headphones, IdCard, KeyRound, Milk, Package,
  PencilRuler, Shirt, Smartphone, Wallet, Watch, type LucideIcon,
} from "lucide-react";
import { th } from "@/lib/constants";
import type { ClaimStatus, Custody, Item, ItemStatus, ItemType } from "@/types/database";

// Pink = lost, blue = found. The only place the school colours carry meaning.
export function TypeMark({ type }: { type: ItemType }) {
  return <span className={`mr-2 inline-block size-2 rounded-full ${type === "lost" ? "bg-school-pink" : "bg-school-blue"}`} aria-hidden />;
}

export function TypeBadge({ type }: { type: ItemType }) {
  return <span className="text-sm text-slate-700"><TypeMark type={type} />{type === "lost" ? "ของหาย" : "พบของ"}</span>;
}

const STATUS_LABEL: Record<ItemStatus, string> = {
  active: "เปิดอยู่", pending: "รอส่งคืน", returned: "คืนเจ้าของแล้ว", closed: "ปิดแล้ว",
};

export function StatusBadge({ status }: { status: ItemStatus }) {
  return <span className="chip bg-slate-100 text-slate-700">{STATUS_LABEL[status]}</span>;
}

// Where a found item is. Finder-kept items show nothing extra.
export function CustodyBadge({ custody }: { custody: Custody }) {
  if (custody === "finder") return null;
  return custody === "office"
    ? <span className="chip bg-slate-100 text-slate-900">อยู่ที่ห้องปกครอง</span>
    : <span className="chip bg-amber-100 text-amber-900">รอครูยืนยัน</span>;
}

const CLAIM_LABEL: Record<ClaimStatus, { text: string; className: string }> = {
  pending: { text: "รอตรวจสอบ", className: "bg-amber-100 text-amber-900" },
  approved: { text: "อนุมัติแล้ว", className: "bg-slate-100 text-slate-900" },
  rejected: { text: "ไม่ผ่าน", className: "bg-slate-100 text-slate-700" },
  returned: { text: "ได้รับของคืนแล้ว", className: "bg-slate-100 text-slate-900" },
};

export function ClaimBadge({ status }: { status: ClaimStatus }) {
  const s = CLAIM_LABEL[status];
  return <span className={`chip ${s.className}`}>{s.text}</span>;
}

const CATEGORY_ICON: Record<string, LucideIcon> = {
  Bottle: Milk, Wallet, Phone: Smartphone, Electronics: Headphones, Keys: KeyRound, Bag: Backpack,
  Clothing: Shirt, Stationery: PencilRuler, Book: BookOpen, "ID card": IdCard, Accessories: Watch,
  "Sports gear": Dumbbell,
};

// No photo: the category as one thin line drawing, on pink for lost and blue for found.
export function ItemImage({ item, className }: { item: Pick<Item, "image_url" | "title"> & Partial<Pick<Item, "category" | "type">>; className: string }) {
  if (!item.image_url) {
    const Icon = (item.category && CATEGORY_ICON[item.category]) || Package;
    return (
      <div className={`flex items-center justify-center ${item.type === "lost" ? "bg-pink-100 text-pink-800" : "bg-sky-100 text-sky-800"} ${className}`}>
        <Icon className="size-[34%] [&_*]:[vector-effect:non-scaling-stroke]" strokeWidth={1.25} aria-hidden />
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

// "วันนี้", "เมื่อวาน", "3 วันก่อน", then the date. Days are counted in Thai time, not the server's.
export function daysAgo(d: string) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const n = Math.round((Date.parse(today) - Date.parse(d)) / 864e5);
  if (n <= 0) return "วันนี้";
  if (n === 1) return "เมื่อวาน";
  return n < 7 ? `${n} วันก่อน` : formatDate(d);
}

// The one thing worth saying about where a report stands, as plain words.
export function statusText(item: Pick<Item, "status" | "custody" | "type">) {
  if (item.status !== "active") return STATUS_LABEL[item.status];
  if (item.type === "lost" || item.custody === "finder") return null;
  return item.custody === "office" ? "อยู่ที่ห้องปกครอง" : "กำลังนำส่งห้องปกครอง";
}

// Where and when, with the day kept in one piece when the line wraps.
const place = (item: Item) => (
  <>{item.type === "lost" ? "หาย" : "พบ"}{item.location !== "Other" && `ที่${th(item.location)}`} <span className="whitespace-nowrap">{daysAgo(item.event_date)}</span></>
);

// The picture, then two lines of words.
export function ItemCard({ item }: { item: Item }) {
  const status = statusText(item);
  return (
    <Link href={`/items/${item.id}`} className="group block rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
      <div className="aspect-square overflow-hidden rounded-3xl">
        <ItemImage item={item} className="size-full transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:group-hover:scale-100" />
      </div>
      <h3 className="mt-4 text-pretty font-medium leading-snug text-slate-900 underline-offset-4 group-hover:underline">{item.title}</h3>
      <p className="mt-1 text-sm text-slate-500"><TypeMark type={item.type} />{place(item)}</p>
      {status && <p className="text-sm text-slate-500">{status}</p>}
    </Link>
  );
}

// One line in the register. `children` are the owner's actions, kept outside the link.
export function ItemRow({ item, note, children }: { item: Item; note?: React.ReactNode; children?: React.ReactNode }) {
  const status = statusText(item);
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
      <Link href={`/items/${item.id}`} className="group flex min-w-0 flex-1 basis-64 items-center gap-4 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
        <ItemImage item={item} className="size-16 shrink-0 rounded-lg" />
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-medium leading-snug text-slate-900 underline-offset-4 group-hover:underline">{item.title}</span>
          <span className="block text-sm text-slate-500"><TypeMark type={item.type} />{item.color === "Multicolor" ? "" : "สี"}{th(item.color)} {place(item)}</span>
          {(status || note) && <span className="block text-sm text-slate-900">{status}{status && note && " "}{note}</span>}
        </span>
      </Link>
      {children}
    </li>
  );
}

export function ItemGrid({ items, empty }: { items: Item[]; empty: React.ReactNode }) {
  if (items.length === 0) return <p className="border-y border-slate-200 py-8 text-slate-600">{empty}</p>;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-14 lg:grid-cols-4">
      {items.map((item) => <ItemCard key={item.id} item={item} />)}
    </div>
  );
}
