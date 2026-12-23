import Link from "next/link";
import { Search } from "lucide-react";
import { ItemCard, ItemGrid, ItemImage, ItemRow, daysAgo } from "@/components/items/ItemCard";
import { getRecentItems, getStats } from "@/lib/items";
import type { Item } from "@/types/database";

const LOST_STEPS = [
  "ค้นดูก่อนว่ามีคนเจอแล้วหรือยัง ถ้ายังไม่มีให้แจ้งของหายไว้",
  "เจอของที่ใช่แล้ว ตอบคำถามที่คนเจอตั้งไว้",
  "ครูอนุมัติแล้วจะได้รหัส 6 ตัว เอาไปรับของที่ห้องปกครองพร้อมบัตรนักเรียน",
];
const FOUND_STEPS = [
  "เอาของไปที่ห้องปกครอง แล้วสแกน QR บนโต๊ะ",
  "ถ่ายรูป บอกว่าเจอที่ไหน และตั้งคำถามที่มีแต่เจ้าของตอบได้",
  "วางของไว้กับครู ที่เหลือครูจัดการให้",
];

export default async function HomePage() {
  const [stats, lost, found] = await Promise.all([getStats(), getRecentItems("lost", 6), getRecentItems("found", 5)]);

  return (
    <>
      {/* The school jersey: pink half for what is lost, blue half for what is found.
          The tagline reads across the seam and the search sits on it. */}
      <section className="bleed relative -mt-8 mb-24 grid md:grid-cols-2">
        <h1 className="sr-only">ของหาย? เราช่วยพากลับได้</h1>
        <Half side="left" big={["ของหาย?"]} line={stats.lost > 0 ? `ตอนนี้มีคนตามหาของอยู่ ${stats.lost} ชิ้น` : "แจ้งไว้ ถ้ามีคนเจอจะได้รู้ว่าเป็นของใคร"} href="/report?type=lost" action="แจ้งของหาย" item={lost[0]} />
        <Half side="right" big={["เราช่วย", "พากลับได้"]} line={stats.returned > 0 ? `คืนเจ้าของไปแล้ว ${stats.returned} ชิ้น รออยู่อีก ${stats.waiting} ชิ้น` : `มีของรอเจ้าของอยู่ ${stats.waiting} ชิ้น`} href="/report?type=found" action="แจ้งว่าเจอของ" item={found[0]} />
        <form action="/explore" role="search" className="absolute inset-x-4 bottom-0 mx-auto flex max-w-2xl translate-y-1/2 items-center gap-2 rounded-2xl bg-surface p-2 shadow-lg">
          <label htmlFor="home-q" className="sr-only">ค้นหาของ</label>
          <Search className="ml-2 size-5 shrink-0 text-slate-500" aria-hidden />
          <input id="home-q" name="q" className="h-12 w-full min-w-0 bg-transparent px-1 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none sm:text-lg" placeholder="เช่น กระบอกน้ำ กุญแจ หูฟัง" />
          <button className="btn h-12 shrink-0 bg-navy px-6 text-base text-white hover:bg-[#22356b]" type="submit">ค้นหา</button>
        </form>
      </section>

      <section aria-labelledby="found">
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="found" className="text-3xl font-semibold tracking-tight sm:text-4xl">เพิ่งมีคนเจอ</h2>
          {found.length > 0 && <Link href="/explore?type=found" className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4 hover:decoration-2">ดูของที่พบทั้งหมด</Link>}
        </div>
        <Mosaic items={found} />
      </section>

      <section aria-labelledby="lost" className="mt-24 grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="lost" className="text-3xl font-semibold tracking-tight sm:text-4xl">เห็นของพวกนี้ไหม</h2>
          <p className="mt-3 max-w-sm text-pretty text-slate-600">เพื่อนกำลังตามหาอยู่ ถ้าเจอให้เก็บไปส่งห้องปกครอง</p>
          {lost.length > 0 && <Link href="/explore?type=lost" className="mt-2 inline-flex min-h-11 items-center font-medium text-pink-800 underline underline-offset-4 hover:decoration-2">ดูของหายทั้งหมด</Link>}
        </div>
        {lost.length > 0
          ? <ul className="rows">{lost.map((it) => <ItemRow key={it.id} item={it} />)}</ul>
          : <p className="border-y border-slate-200 py-8 text-slate-600">ตอนนี้ยังไม่มีใครแจ้งของหาย</p>}
      </section>

      <section aria-labelledby="how" className="bleed -mb-8 mt-24 bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 id="how" className="text-3xl font-semibold tracking-tight sm:text-4xl">ของทุกชิ้นผ่านห้องปกครอง</h2>
          <div className="mt-10 grid gap-12 md:grid-cols-2 md:gap-16">
            <Steps title="ถ้าทำของหาย" tone="text-[#f59bc8]" steps={LOST_STEPS} />
            <Steps title="ถ้าเจอของ" tone="text-[#74cbee]" steps={FOUND_STEPS} />
          </div>
        </div>
      </section>
    </>
  );
}

function Half({ side, big, line, href, action, item }: { side: "left" | "right"; big: string[]; line: string; href: string; action: string; item?: Item }) {
  const left = side === "left";
  return (
    <div className={left ? "bg-school-pink" : "bg-school-blue"}>
      <div className={`flex h-full max-w-[36rem] items-end justify-between gap-6 px-4 pt-10 sm:px-6 md:min-h-[27rem] md:pb-24 md:pt-16 ${left ? "ml-auto pb-10" : "mr-auto pb-20 md:pl-10"}`}>
        <div className="min-w-0">
          <p className="text-5xl font-semibold leading-[1.15] tracking-tight text-white sm:text-6xl lg:text-7xl lg:leading-[1.15]" aria-hidden>
            {big.map((w) => <span key={w} className="block whitespace-nowrap">{w}</span>)}
          </p>
          <p className="mt-3 text-pretty text-lg text-[#0d1836]">{line}</p>
          <Link href={href} className="btn mt-6 h-12 bg-white px-6 text-base text-[#14224a] hover:bg-[#14224a] hover:text-white focus-visible:outline-white">{action}</Link>
        </div>
        {item && (
          <Link href={`/items/${item.id}`} className="group hidden w-40 shrink-0 bg-white p-2 pb-3 text-[#14224a] shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white xl:block">
            <span className="block aspect-square overflow-hidden"><ItemImage item={item} className="size-full transition-transform duration-500 group-hover:scale-[1.03]" /></span>
            <span className="mt-2 block truncate text-sm font-semibold">{item.title}</span>
            <span className="block text-xs">{left ? "หาย" : "เจอ"} {daysAgo(item.event_date)}</span>
          </Link>
        )}
      </div>
    </div>
  );
}

// Four or five finds make one block: the newest large, the rest around it. Fewer use the plain grid.
function Mosaic({ items }: { items: Item[] }) {
  if (items.length < 4) return <ItemGrid items={items} empty={<>ยังไม่มีใครแจ้งพบของ <Link href="/report?type=found" className="font-medium text-accent underline underline-offset-4">แจ้งว่าเจอของ</Link></>} />;
  const [first, ...rest] = items;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
      <div className="col-span-2 lg:row-span-2"><ItemCard item={first} shape="fill" large /></div>
      {rest.map((it, i) => {
        const wide = rest.length === 3 && i === 2;
        return <div key={it.id} className={wide ? "col-span-2" : ""}><ItemCard item={it} shape={wide ? "wide" : "square"} /></div>;
      })}
    </div>
  );
}

function Steps({ title, tone, steps }: { title: string; tone: string; steps: string[] }) {
  return (
    <div>
      <h3 className={`text-xl font-semibold ${tone}`}>{title}</h3>
      <ol className="mt-4 divide-y divide-white/20 border-y border-white/20">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-5 py-4">
            <span className={`w-4 shrink-0 text-lg font-semibold ${tone}`} aria-hidden>{i + 1}</span>
            <span className="text-pretty text-lg leading-relaxed">{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
