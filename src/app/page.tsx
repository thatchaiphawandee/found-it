import Link from "next/link";
import { ItemGrid, ItemImage, ItemRow } from "@/components/items/ItemCard";
import { th } from "@/lib/constants";
import { getRecentItems, getStats } from "@/lib/items";
import type { Item } from "@/types/database";

const LINK = "inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent";

// The things students lose most, one tap from the search page.
const SHORTCUTS = ["Wallet", "Keys", "Phone", "Bottle", "Bag", "Clothing"];

export default async function HomePage() {
  const [stats, lost, found] = await Promise.all([getStats(), getRecentItems("lost", 6), getRecentItems("found", 4)]);

  return (
    <div className="space-y-20 sm:space-y-24">
      {/* Search on the left; on the right the two ways in, pink for lost and blue for found */}
      <section className="grid items-center gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        <div>
          <h1 className="text-[clamp(3rem,6.4vw,5.5rem)] font-medium leading-[1.15] tracking-tight">
            <span className="text-school-pink">ของหาย?</span>
            <br />
            <span className="text-school-blue"><span className="inline-block">เราช่วย</span><span className="inline-block">พากลับได้</span></span>
          </h1>
          <form action="/explore" role="search" className="mt-8 flex items-center gap-2 rounded-3xl border border-slate-300 p-2 pl-6 transition-colors focus-within:border-accent">
            <label htmlFor="home-q" className="sr-only">ค้นหาของ</label>
            <input id="home-q" name="q" className="h-12 w-full min-w-0 bg-transparent text-lg placeholder:text-slate-500 focus:outline-none" placeholder="คุณกำลังหาอะไร" />
            <button className="btn h-12 shrink-0 rounded-2xl bg-slate-900 px-6 text-base text-ground hover:bg-slate-700" type="submit">ค้นหา</button>
          </form>
          <ul aria-label="ค้นตามประเภทของ" className="mt-4 flex flex-wrap gap-2">
            {SHORTCUTS.map((c) => (
              <li key={c}>
                <Link href={`/explore?category=${encodeURIComponent(c)}`} className="inline-flex min-h-11 items-center rounded-2xl bg-slate-100 px-4 text-sm text-slate-700 transition-colors hover:bg-sky-100 hover:text-sky-900 focus-visible:outline-2 focus-visible:outline-accent">{th(c)}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Way tone="bg-pink-50" text="text-pink-900" button="btn-primary" count={stats.lost} label="ชิ้นกำลังตามหา" items={lost} href="/report?type=lost" action="แจ้งของหาย" />
          <Way tone="bg-sky-50" text="text-sky-900" button="btn-blue" count={stats.waiting} label="ชิ้นรอเจ้าของ" items={found} href="/report?type=found" action="แจ้งว่าเจอของ" />
        </div>
      </section>

      <section aria-labelledby="found">
        <Heading id="found" title="เพิ่งมีคนเจอ" href={found.length > 0 ? "/explore?type=found" : undefined} />
        <ItemGrid items={found} empty="ยังไม่มีใครแจ้งพบของ" />
      </section>

      <section aria-labelledby="lost">
        <Heading id="lost" title="กำลังตามหา" href={lost.length > 0 ? "/explore?type=lost" : undefined} />
        {lost.length > 0
          ? <ul className="grid border-t border-slate-200 lg:grid-cols-2 lg:gap-x-14 [&>li]:border-b [&>li]:border-slate-200">{lost.map((it) => <ItemRow key={it.id} item={it} />)}</ul>
          : <p className="text-slate-600">ตอนนี้ยังไม่มีใครแจ้งของหาย</p>}
      </section>

      <section aria-labelledby="how">
        <h2 id="how" className="mb-6 text-2xl font-medium">คืนของที่ห้องปกครอง</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Steps title="ถ้าทำของหาย" tone="bg-pink-50" text="text-pink-800" steps={["ค้นหาของ ถ้ายังไม่มีให้แจ้งไว้", "ตอบคำถามที่คนเจอตั้งไว้", "เอารหัสกับบัตรนักเรียนไปรับที่ห้องปกครอง"]} />
          <Steps title="ถ้าเจอของ" tone="bg-sky-50" text="text-sky-800" steps={["เอาของไปส่งห้องปกครอง", "สแกน QR บนโต๊ะ กรอกว่าเจอที่ไหน", "วางของไว้กับครู"]} />
        </div>
      </section>
    </div>
  );
}

function Heading({ id, title, href }: { id: string; title: string; href?: string }) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-6">
      <h2 id={id} className="text-2xl font-medium">{title}</h2>
      {href && <Link href={href} className={LINK}>ดูทั้งหมด</Link>}
    </div>
  );
}

// One way in: how many are open right now, the newest three, and the button.
function Way(props: { tone: string; text: string; button: string; count: number; label: string; items: Item[]; href: string; action: string }) {
  return (
    <div className={`flex flex-col justify-between gap-6 rounded-3xl p-6 ${props.tone}`}>
      <div className="flex items-center justify-between gap-4">
        <p className={`whitespace-nowrap ${props.text}`}><span className="block text-4xl leading-tight lg:mr-2 lg:inline font-medium tabular-nums">{props.count.toLocaleString("th-TH")}</span>{props.label}</p>
        <div className="flex gap-2 max-[379px]:[&>*:nth-child(3)]:hidden">
          {props.items.slice(0, 3).map((it) => (
            <Link key={it.id} href={`/items/${it.id}`} aria-label={it.title} className="size-12 overflow-hidden rounded-2xl transition-opacity lg:size-14 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-accent">
              <ItemImage item={it} className="size-full" />
            </Link>
          ))}
        </div>
      </div>
      <Link href={props.href} className={`${props.button} h-12 text-base`}>{props.action}</Link>
    </div>
  );
}

function Steps({ title, tone, text, steps }: { title: string; tone: string; text: string; steps: string[] }) {
  return (
    <div className={`rounded-3xl p-6 sm:p-8 ${tone}`}>
      <h3 className={`text-xl font-medium ${text}`}>{title}</h3>
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => <li key={s} className="flex gap-4 text-slate-800"><span className={`w-3 shrink-0 font-medium ${text}`} aria-hidden>{i + 1}</span>{s}</li>)}
      </ol>
    </div>
  );
}
