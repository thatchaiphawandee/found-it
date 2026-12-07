import Link from "next/link";
import { ArrowRight, PackageOpen, Search, SearchX } from "lucide-react";
import { ItemGrid } from "@/components/items/ItemCard";
import { getRecentItems, getStats } from "@/lib/items";

const STEPS = [
  { title: "แจ้งของ", body: "เจอของ เอาไปส่งห้องปกครองแล้วสแกน QR กรอกฟอร์ม ทำของหายก็แจ้งไว้ได้" },
  { title: "ดูของที่ตรงกัน", body: "ระบบเรียงของที่น่าจะใช่ไว้บนสุดเป็นเปอร์เซ็นต์" },
  { title: "ตอบคำถามแล้วรับของ", body: "ตอบคำถามลับให้ถูก ครูอนุมัติแล้วไปรับที่ห้องปกครองพร้อมบัตรนักเรียน" },
];

export default async function HomePage() {
  const [stats, lost, found] = await Promise.all([getStats(), getRecentItems("lost", 8), getRecentItems("found", 4)]);

  return (
    <div className="space-y-14 sm:space-y-20">
      {/* Hero: search first, then the two ways in */}
      <section className="rounded-3xl bg-pink-50 px-4 py-10 text-center sm:px-10 sm:py-16">
        <h1 className="hero-heading mx-auto max-w-[680px] text-4xl font-semibold leading-10 sm:text-6xl sm:leading-none">
          ของหาย?
          <br />
          เราช่วยพากลับได้
        </h1>
        <p className="mx-auto mt-4 max-w-[680px] text-pretty text-base text-slate-600 sm:text-lg">
          ค้นของที่มีคนเจอในโรงเรียน หรือแจ้งของของคุณ แล้วระบบจะหาของที่ตรงกันให้
        </p>

        <form action="/explore" role="search" className="mx-auto mt-8 flex max-w-xl gap-2">
          <label htmlFor="home-q" className="sr-only">ค้นหาของ</label>
          <input id="home-q" name="q" className="input h-12 text-base" placeholder="เช่น กระบอกน้ำ กระเป๋าตังค์ หูฟัง" />
          <button className="btn-primary h-12 px-5" type="submit">
            <Search className="size-5" aria-hidden /><span className="sr-only sm:not-sr-only">ค้นหา</span>
          </button>
        </form>

        <div className="mx-auto mt-4 grid max-w-xl gap-3 sm:grid-cols-2">
          <Link href="/report?type=lost" className="btn h-12 border border-pink-200 bg-surface text-base text-pink-800 hover:bg-pink-100">
            <SearchX className="size-5" aria-hidden />ฉันทำของหาย
          </Link>
          <Link href="/report?type=found" className="btn h-12 border border-sky-200 bg-surface text-base text-sky-800 hover:bg-sky-100">
            <PackageOpen className="size-5" aria-hidden />ฉันเจอของ
          </Link>
        </div>

        <dl className="mx-auto mt-8 flex max-w-xl flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-600">
          <Stat value={stats.lost} label="ชิ้นกำลังตามหา" dot="bg-pink-500" />
          <Stat value={stats.waiting} label="ชิ้นรอเจ้าของ" dot="bg-sky-500" />
          <Stat value={stats.returned} label="ชิ้นคืนแล้ว" dot="bg-emerald-500" />
        </dl>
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

      <section aria-labelledby="how" className="space-y-6">
        <h2 id="how" className="text-2xl font-semibold text-slate-900">ใช้งานยังไง</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card flex gap-4 p-5">
              <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold text-white ${"bg-brand"}`}>{i + 1}</span>
              <div>
                <h3 className="font-medium text-slate-900">{s.title}</h3>
                <p className="mt-1 text-pretty text-sm text-slate-600">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Stat({ value, label, dot }: { value: number; label: string; dot: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`size-2 rounded-full ${dot}`} aria-hidden />
      <dt className="sr-only">{label}</dt>
      <dd><span className="font-semibold text-slate-900">{value.toLocaleString("th-TH")}</span> {label}</dd>
    </div>
  );
}

function ItemsSection(props: { id: string; title: string; hint: string; href: string; items: Awaited<ReturnType<typeof getRecentItems>>; empty: React.ReactNode }) {
  return (
    <section aria-labelledby={props.id} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id={props.id} className="text-2xl font-semibold text-slate-900">{props.title}</h2>
          <p className="mt-1 text-sm text-slate-600">{props.hint}</p>
        </div>
        {props.items.length > 0 && (
          <Link href={props.href} className="flex min-h-11 items-center gap-1 text-sm font-medium text-accent hover:underline">
            ดูทั้งหมด <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>
      <ItemGrid items={props.items} empty={props.empty} />
    </section>
  );
}
