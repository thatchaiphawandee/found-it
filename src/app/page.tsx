import Link from "next/link";
import { ItemGrid, ItemRow } from "@/components/items/ItemCard";
import { getRecentItems } from "@/lib/items";

const LINK = "inline-flex min-h-11 items-center underline underline-offset-4 decoration-slate-300 transition-colors hover:decoration-slate-900 focus-visible:outline-2 focus-visible:outline-accent";

export default async function HomePage() {
  const [lost, found] = await Promise.all([getRecentItems("lost", 5), getRecentItems("found", 4)]);

  return (
    <div className="space-y-28 sm:space-y-40">
      {/* One headline, one field, two links. The question mark is the page's only colour. */}
      <section className="pt-10 sm:pt-20">
        <h1 className="text-[clamp(3rem,9vw,7.5rem)] font-medium leading-[1.12] tracking-tight">
          ของหาย<span className="text-school-pink">?</span>
          <br />
          <span className="inline-block">เราช่วย</span><span className="inline-block">พากลับได้</span>
        </h1>
        <form action="/explore" role="search" className="mt-12 flex max-w-2xl items-center gap-4 border-b border-slate-900 focus-within:border-b-2 sm:mt-20">
          <label htmlFor="home-q" className="sr-only">ค้นหาของ</label>
          <input id="home-q" name="q" className="h-14 w-full min-w-0 bg-transparent text-xl placeholder:text-slate-500 focus:outline-none sm:text-2xl" placeholder="คุณกำลังหาอะไร" />
          <button className="h-14 shrink-0 px-2 text-lg font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent" type="submit">ค้นหา</button>
        </form>
        <p className="mt-6 flex flex-wrap gap-x-8">
          <Link href="/report?type=lost" className={LINK}>แจ้งของหาย</Link>
          <Link href="/report?type=found" className={LINK}>แจ้งว่าเจอของ</Link>
        </p>
      </section>

      <section aria-labelledby="found">
        <Heading id="found" title="เพิ่งมีคนเจอ" href={found.length > 0 ? "/explore?type=found" : undefined} />
        <ItemGrid items={found} empty="ยังไม่มีใครแจ้งพบของ" />
      </section>

      <section aria-labelledby="lost">
        <Heading id="lost" title="กำลังตามหา" href={lost.length > 0 ? "/explore?type=lost" : undefined} />
        {lost.length > 0
          ? <ul className="rows">{lost.map((it) => <ItemRow key={it.id} item={it} />)}</ul>
          : <p className="text-slate-600">ตอนนี้ยังไม่มีใครแจ้งของหาย</p>}
      </section>

      <section aria-labelledby="how" className="grid gap-x-16 gap-y-10 md:grid-cols-3">
        <h2 id="how" className="text-2xl font-medium">คืนของที่ห้องปกครอง</h2>
        <p className="max-w-sm text-pretty leading-relaxed text-slate-600">
          <b className="block font-medium text-slate-900">ถ้าทำของหาย</b>
          ค้นหาของ ตอบคำถามที่คนเจอตั้งไว้ แล้วเอารหัสกับบัตรนักเรียนไปรับที่ห้องปกครอง
        </p>
        <p className="max-w-sm text-pretty leading-relaxed text-slate-600">
          <b className="block font-medium text-slate-900">ถ้าเจอของ</b>
          เอาไปส่งห้องปกครอง สแกน QR บนโต๊ะ กรอกว่าเจอที่ไหน แล้ววางไว้กับครู
        </p>
      </section>
    </div>
  );
}

function Heading({ id, title, href }: { id: string; title: string; href?: string }) {
  return (
    <div className="mb-8 flex items-baseline justify-between gap-6">
      <h2 id={id} className="text-2xl font-medium">{title}</h2>
      {href && <Link href={href} className={LINK}>ดูทั้งหมด</Link>}
    </div>
  );
}
