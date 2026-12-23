import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { ItemGrid } from "@/components/items/ItemCard";
import { CATEGORIES, COLORS, LOCATIONS, th } from "@/lib/constants";
import { searchItems } from "@/lib/items";

export const metadata: Metadata = { title: "ค้นหาของ" };

const TYPES = [["", "ทั้งหมด"], ["lost", "ของหาย"], ["found", "พบของ"]] as const;

// Filters live in the URL (?type=found&color=Blue), so results can be shared and the
// back button works. The form is a plain GET form: no client JavaScript needed.
export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const filters = { q: one("q"), type: one("type"), category: one("category"), color: one("color"), location: one("location") };
  const { items, total, page, pages } = await searchItems({ ...filters, page: Number(one("page")) || 1 });

  const advanced = [filters.category, filters.color, filters.location].filter(Boolean).length;
  const hrefWith = (change: Record<string, string>) => {
    const params = new URLSearchParams(Object.entries({ ...filters, ...change }).filter(([, v]) => v));
    return params.size ? `/explore?${params}` : "/explore";
  };
  const pageHref = (p: number) => hrefWith({ page: String(p) });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">ค้นหาของ</h1>
        <p className="mt-1 text-slate-600">มีอยู่ {total} รายการ</p>
      </div>

      {/* Lost / found switch: plain links keep the other filters and work without JS */}
      <nav aria-label="ประเภทรายงาน" className="flex gap-6 border-b border-slate-200">
        {TYPES.map(([value, label]) => (
          <Link
            key={value}
            href={hrefWith({ type: value, page: "" })}
            aria-current={filters.type === value ? "page" : undefined}
            className={`-mb-px inline-flex min-h-11 items-center border-b-4 border-transparent text-lg font-medium text-slate-600 hover:text-slate-900 aria-[current=page]:text-slate-900 ${value === "found" ? "aria-[current=page]:border-school-blue" : value === "lost" ? "aria-[current=page]:border-school-pink" : "aria-[current=page]:border-slate-900"}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      <form className="space-y-2" role="search">
        <input type="hidden" name="type" value={filters.type} />
        <div className="flex gap-2">
          <label htmlFor="q" className="sr-only">คำค้นหา</label>
          <input id="q" name="q" defaultValue={filters.q} className="input h-12 text-lg" placeholder="เช่น กระบอกน้ำ หูฟัง" />
          <button className="btn h-12 bg-navy px-5 text-base text-white hover:bg-[#22356b]" type="submit">
            <Search className="size-5" aria-hidden /><span className="sr-only sm:not-sr-only">ค้นหา</span>
          </button>
        </div>
        {/* Secondary filters fold away so results show on the first phone screen */}
        <details open={advanced > 0} className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal className="size-4" aria-hidden />
            ตัวกรองเพิ่ม{advanced > 0 && <span className="font-semibold text-pink-800">{advanced}</span>}
            <ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
          </summary>
          <div className="grid gap-3 pt-2 sm:grid-cols-3">
            <Select name="category" label="ประเภทของ" value={filters.category} options={CATEGORIES} />
            <Select name="color" label="สี" value={filters.color} options={COLORS} />
            <Select name="location" label="สถานที่" value={filters.location} options={LOCATIONS} />
          </div>
          <div className="flex gap-2 pt-3">
            <button className="btn-primary" type="submit">ใช้ตัวกรอง</button>
            <Link href="/explore" className="btn-secondary">ล้างทั้งหมด</Link>
          </div>
        </details>
      </form>

      <ItemGrid items={items} empty={<>ไม่พบของที่ตรงกับตัวกรอง <Link href="/report" className="font-medium text-accent hover:underline">แจ้งของ</Link></>} />

      {pages > 1 && (
        <nav aria-label="หน้า" className="flex items-center justify-center gap-3 text-sm">
          {page > 1 ? <Link href={pageHref(page - 1)} className="btn-secondary">ก่อนหน้า</Link> : <span className="btn-secondary opacity-50">ก่อนหน้า</span>}
          <span className="text-slate-600">หน้า {page} จาก {pages}</span>
          {page < pages ? <Link href={pageHref(page + 1)} className="btn-secondary">ถัดไป</Link> : <span className="btn-secondary opacity-50">ถัดไป</span>}
        </nav>
      )}
    </div>
  );
}

function Select(props: { name: string; label: string; value: string; options: readonly string[]; labels?: Record<string, string> }) {
  return (
    <div>
      <label htmlFor={props.name} className="label">{props.label}</label>
      <select id={props.name} name={props.name} defaultValue={props.value} className="input">
        <option value="">ทั้งหมด</option>
        {props.options.map((o) => <option key={o} value={o}>{props.labels?.[o] ?? th(o)}</option>)}
      </select>
    </div>
  );
}
