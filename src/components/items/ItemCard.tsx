import Link from "next/link";
import {
  Backpack, BookOpen, Dumbbell, Headphones, IdCard, KeyRound, Milk, Package,
  PencilRuler, Shirt, Smartphone, Wallet, Watch, type LucideIcon,
} from "lucide-react";
import { th } from "@/lib/constants";
import type { ClaimStatus, Custody, Item, ItemStatus, ItemType } from "@/types/database";

export function TypeBadge({ type }: { type: ItemType }) {
  return (
    <span className={`chip ${type === "lost" ? "bg-brand text-white" : "bg-blue text-white"}`}>
      {type === "lost" ? "ของหาย" : "พบของ"}
    </span>
  );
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
    ? <span className="chip bg-emerald-100 text-emerald-900">อยู่ที่ห้องปกครอง</span>
    : <span className="chip bg-amber-100 text-amber-900">รอครูยืนยัน</span>;
}

const CLAIM_LABEL: Record<ClaimStatus, { text: string; className: string }> = {
  pending: { text: "รอตรวจสอบ", className: "bg-amber-100 text-amber-900" },
  approved: { text: "อนุมัติแล้ว", className: "bg-sky-100 text-sky-900" },
  rejected: { text: "ไม่ผ่าน", className: "bg-slate-100 text-slate-700" },
  returned: { text: "ได้รับของคืนแล้ว", className: "bg-emerald-100 text-emerald-900" },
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

// The reported colour as paint, with an ink that reads on it.
const PAINT: Record<string, [string, string]> = {
  Black: ["#23262e", "#ffffff"], White: ["#eef1f6", "#14224a"], Gray: ["#a3aab6", "#14224a"], Blue: ["#2f7fd1", "#ffffff"],
  Navy: ["#1d2f5e", "#ffffff"], Red: ["#d2373f", "#ffffff"], Pink: ["#f29ac4", "#4a0c2e"], Purple: ["#7d55a8", "#ffffff"],
  Green: ["#3b9a64", "#ffffff"], Yellow: ["#f6cb3c", "#14224a"], Orange: ["#ef8a34", "#14224a"], Brown: ["#8a5a3c", "#ffffff"],
  Silver: ["#c9cfd8", "#14224a"], Gold: ["#cfa540", "#14224a"],
  Multicolor: ["linear-gradient(115deg, #ef8a34 33%, #f6cb3c 33% 66%, #3b9a64 66%)", "#14224a"],
};

// No photo: a panel in the item's own colour with its category drawn large. It helps
// someone scanning for "my orange wallet", and no two items look stamped from one mould.
export function ItemImage({ item, className }: { item: Pick<Item, "image_url" | "title"> & Partial<Pick<Item, "category" | "color">>; className: string }) {
  if (!item.image_url) {
    const Icon = (item.category && CATEGORY_ICON[item.category]) || Package;
    const [background, color] = (item.color && PAINT[item.color]) || PAINT.White;
    return (
      <div className={`relative overflow-hidden ${className}`} style={{ background, color }}>
        <Icon className="absolute -bottom-[10%] -right-[8%] size-[78%] [&_*]:[vector-effect:non-scaling-stroke]" strokeWidth={2.5} aria-hidden />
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

const place = (item: Item) => `${item.type === "lost" ? "หาย" : "พบ"}${item.location === "Other" ? "" : `ที่${th(item.location)}`} ${daysAgo(item.event_date)}`;

// Picture first, words under it. `shape` sets the picture's proportions; "fill" takes the row's height.
export function ItemCard({ item, shape = "square", large = false }: { item: Item; shape?: "square" | "wide" | "fill"; large?: boolean }) {
  const status = statusText(item);
  const box = { square: "aspect-square", wide: "aspect-square sm:aspect-[2/1]", fill: "aspect-[4/3] lg:aspect-auto lg:min-h-0 lg:flex-1" }[shape];
  return (
    <Link href={`/items/${item.id}`} className="group flex h-full flex-col rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
      <div className={`relative overflow-hidden rounded-lg ${box}`}>
        <ItemImage item={item} className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100" />
        <span className={`absolute left-0 top-0 rounded-br-lg px-2.5 py-1 text-xs font-semibold text-white ${item.type === "lost" ? "bg-brand" : "bg-blue"}`}>
          {item.type === "lost" ? "หาย" : "พบ"}
        </span>
      </div>
      <h3 className={`mt-3 text-pretty font-semibold leading-snug text-slate-900 decoration-2 underline-offset-4 group-hover:underline ${large ? "text-2xl" : "text-base"}`}>{item.title}</h3>
      <p className="mt-0.5 text-sm text-slate-600">{place(item)}</p>
      {status && <p className="text-sm font-medium text-accent">{status}</p>}
    </Link>
  );
}

// One line in the register. `children` are the owner's actions, kept outside the link.
export function ItemRow({ item, note, children }: { item: Item; note?: React.ReactNode; children?: React.ReactNode }) {
  const status = statusText(item);
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
      <Link href={`/items/${item.id}`} className="group flex min-w-0 flex-1 basis-64 items-center gap-4 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
        <ItemImage item={item} className="size-16 shrink-0 rounded-lg sm:size-20" />
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold leading-snug text-slate-900 decoration-2 underline-offset-4 group-hover:underline">{item.title}</span>
          <span className="block text-sm text-slate-600">{item.color === "Multicolor" ? "" : "สี"}{th(item.color)} {place(item)}</span>
          {(status || note) && <span className="block text-sm font-medium text-accent">{status}{status && note && " "}{note}</span>}
        </span>
      </Link>
      {children}
    </li>
  );
}

export function ItemGrid({ items, empty }: { items: Item[]; empty: React.ReactNode }) {
  if (items.length === 0) return <p className="border-y border-slate-200 py-8 text-slate-600">{empty}</p>;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
      {items.map((item) => <ItemCard key={item.id} item={item} />)}
    </div>
  );
}
