import Link from "next/link";
import { ArrowRight, BadgeCheck, PackageOpen, QrCode, Search, SearchX } from "lucide-react";
import { ItemCard, ItemGrid } from "@/components/items/ItemCard";
import { getRecentItems, getStats } from "@/lib/items";
import type { Item } from "@/types/database";

const STEPS = [
  { icon: QrCode, tint: "bg-school-pink text-[#4a0c2e]", title: "แจ้งของ", body: "เจอของ เอาไปส่งห้องปกครองแล้วสแกน QR กรอกฟอร์ม ทำของหายก็แจ้งไว้ได้" },
  { icon: Search, tint: "bg-school-blue text-[#032c44]", title: "ดูของที่ตรงกัน", body: "ระบบเรียงของที่น่าจะใช่ไว้บนสุด พร้อมบอกเป็นเปอร์เซ็นต์ว่าตรงแค่ไหน" },
  { icon: BadgeCheck, tint: "bg-[#9fe0c0] text-[#0d3b26]", title: "ตอบคำถามแล้วรับของ", body: "ตอบคำถามยืนยัน ครูตรวจแล้วไปรับที่ห้องปกครองพร้อมบัตรนักเรียน" },
];

export default async function HomePage() {
  const [stats, lost, found] = await Promise.all([getStats(), getRecentItems("lost", 8), getRecentItems("found", 4)]);
  const stack = [found[0], lost[0], found[1] ?? lost[1]].filter(Boolean) as Item[];

  return (
    <div className="space-y-20 sm:space-y-28">
      {/* Hero: search first, then the two ways in; the newest tags hang beside it */}
      <section className="grid items-center gap-12 pt-4 sm:pt-10 lg:min-h-[calc(100svh-11rem)] lg:grid-cols-[1.05fr_1fr] lg:pt-0">
        <div className="text-center lg:text-left">
          <h1 className="rise mx-auto max-w-[680px] text-5xl font-semibold leading-[1.05] tracking-tight text-slate-900 sm:text-7xl lg:mx-0">
            ของหาย?
            <br />
            เราช่วย<span className="marker">พากลับ</span>ได้
          </h1>
          <p className="rise rise-1 mx-auto mt-5 max-w-[560px] text-pretty text-lg text-slate-600 lg:mx-0">
            ค้นของที่มีคนเจอในโรงเรียน หรือแจ้งของของคุณไว้ แล้วระบบจะหาของที่ตรงกันให้ ของทุกชิ้นคืนผ่านห้องปกครอง
          </p>

          <form action="/explore" role="search" className="rise rise-2 mx-auto mt-8 flex max-w-xl items-center gap-2 rounded-2xl border border-slate-200 bg-surface p-2 shadow-lg lg:mx-0">
            <label htmlFor="home-q" className="sr-only">ค้นหาของ</label>
            <Search className="ml-2 size-5 shrink-0 text-slate-400" aria-hidden />
            <input id="home-q" name="q" className="h-12 w-full min-w-0 bg-transparent px-1 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none" placeholder="เช่น กระบอกน้ำ กระเป๋าตังค์ หูฟัง" />
            <button className="btn-primary h-12 shrink-0 px-6 text-base" type="submit">ค้นหา</button>
          </form>

          <div className="rise rise-2 mx-auto mt-4 grid max-w-xl gap-3 sm:grid-cols-2 lg:mx-0">
            <Link href="/report?type=lost" className="btn-secondary h-12 text-base">
              <SearchX className="size-5 text-brand" aria-hidden />ฉันทำของหาย
            </Link>
            <Link href="/report?type=found" className="btn-secondary h-12 text-base">
              <PackageOpen className="size-5 text-accent" aria-hidden />ฉันเจอของ
            </Link>
          </div>

          <dl className="rise rise-3 mx-auto mt-10 grid max-w-xl grid-cols-3 divide-x divide-slate-200 lg:mx-0">
            <Stat value={stats.lost} label="กำลังตามหา" />
            <Stat value={stats.waiting} label="รอเจ้าของมารับ" />
            <Stat value={stats.returned} label="คืนเจ้าของแล้ว" />
          </dl>
        </div>

        {stack.length > 0 && <TagStack items={stack} />}
      </section>

      <ItemsSection
        id="lost"
        title="ตอนนี้กำลังตามหา"
        hint="ถ้าคุณเห็นของเหล่านี้ กดเข้าไปดูแล้วแจ้งพบได้เลย"
        href="/explore?type=lost"
        items={lost}
        empty={<>ตอนนี้ยังไม่มีใครแจ้งของหาย <Link href="/report?type=lost" className="font-medium text-accent hover:underline">แจ้งของหาย</Link></>}
      />

      <ItemsSection
        id="found"
        title="เพิ่งมีคนเจอ"
        hint="ของคุณอยู่ในนี้ไหม กดดูแล้วตอบคำถามเพื่อขอรับคืน"
        href="/explore?type=found"
        items={found}
        empty={<>ยังไม่มีใครแจ้งพบของ <Link href="/report?type=found" className="font-medium text-accent hover:underline">แจ้งพบของ</Link></>}
      />

      {/* How it works: one dark band, the steps strung on one line like tags on a cord */}
      <section aria-labelledby="how" className="mx-[calc(50%-50vw)] bg-[#1c1917] px-4 py-16 text-[#f4f1ec] ring-1 ring-white/5 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="how" className="text-3xl font-semibold sm:text-4xl">ใช้งานยังไง</h2>
            <Link href="/report" className="btn h-11 bg-[#f4f1ec] px-5 text-[#1c1917] hover:bg-white">
              เริ่มแจ้งของ <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ol className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            <span className="absolute left-7 top-7 hidden h-0 w-[calc(100%-3.5rem)] border-t-2 border-dashed border-white/20 md:block" aria-hidden />
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative flex gap-4 md:block">
                <span className={`relative grid size-14 shrink-0 place-items-center rounded-2xl shadow-[0_10px_24px_-10px_rgb(0_0_0/0.8)] ${s.tint}`}>
                  <s.icon className="size-6" aria-hidden />
                </span>
                <div className="md:mt-6">
                  <p className="font-mono text-xs tracking-widest text-white/50">ขั้นที่ {i + 1}</p>
                  <h3 className="mt-1 text-xl font-medium">{s.title}</h3>
                  <p className="mt-2 max-w-xs text-pretty text-sm leading-6 text-white/70">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="px-3 first:pl-0 lg:px-6 lg:first:pl-0">
      <dt className="text-xs text-slate-500 sm:text-sm">{label}</dt>
      <dd className="text-3xl font-semibold tabular-nums text-slate-900 sm:text-4xl">{value.toLocaleString("th-TH")}</dd>
    </div>
  );
}

// The newest reports hung from one rail, one behind another.
// Only the front tag is a link; the two behind it are scenery.
function TagStack({ items }: { items: Item[] }) {
  const [front, ...back] = items;
  // Each string runs from the rail down to the tag's hole (12px below the card top + the hole's radius).
  const place = [
    { box: "-translate-x-24 translate-y-10 scale-[0.88]", top: "top-14", string: "-top-[128px] h-[147px]" },
    { box: "translate-x-24 translate-y-4 scale-[0.92]", top: "top-14", string: "-top-[91px] h-[110px]" },
  ];
  return (
    <div className="rise rise-2 relative mx-auto hidden h-[30rem] w-full max-w-md lg:block" aria-label="ของที่เพิ่งแจ้ง">
      <span className="absolute -inset-x-4 top-0 h-1.5 rounded-full bg-slate-300 shadow-[0_2px_0_rgb(255_255_255/0.7)]" aria-hidden />
      {back.map((it, i) => (
        <div key={it.id} inert className={`absolute inset-x-12 ${place[i].top} ${place[i].box}`} aria-hidden>
          <span className={`absolute left-1/2 z-20 w-0.5 -translate-x-1/2 bg-slate-400 ${place[i].string}`} />
          <ItemCard item={it} />
        </div>
      ))}
      <div className="absolute inset-x-12 top-20 z-10">
        <span className="absolute -top-20 left-1/2 z-20 h-[99px] w-0.5 -translate-x-1/2 bg-slate-500" aria-hidden />
        <ItemCard item={front} />
      </div>
    </div>
  );
}

function ItemsSection(props: { id: string; title: string; hint: string; href: string; items: Awaited<ReturnType<typeof getRecentItems>>; empty: React.ReactNode }) {
  return (
    <section aria-labelledby={props.id} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id={props.id} className="text-3xl font-semibold text-slate-900 sm:text-4xl">{props.title}</h2>
          <p className="mt-2 text-slate-600">{props.hint}</p>
        </div>
        {props.items.length > 0 && (
          <Link href={props.href} className="group flex min-h-11 items-center gap-1 text-sm font-medium text-accent">
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">ดูทั้งหมด</span>
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
          </Link>
        )}
      </div>
      <ItemGrid items={props.items} empty={props.empty} />
    </section>
  );
}
