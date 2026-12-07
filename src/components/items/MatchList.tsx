import Link from "next/link";
import { th } from "@/lib/constants";
import type { Match, MatchLevel } from "@/lib/matching";
import type { Item } from "@/types/database";
import { ItemImage, formatDate } from "./ItemCard";

const LEVEL: Record<MatchLevel, { text: string; className: string }> = {
  strong: { text: "ตรงกันมาก", className: "bg-emerald-100 text-emerald-900" },
  possible: { text: "อาจตรงกัน", className: "bg-sky-100 text-sky-900" },
  low: { text: "ใกล้เคียงน้อย", className: "bg-slate-100 text-slate-700" },
};

const REASON: Record<string, string> = { category: "ประเภท", color: "สี", location: "สถานที่", date: "วันที่ใกล้กัน" };

export function MatchList({ matches, forType }: { matches: Match<Item>[]; forType: Item["type"] }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">
          {forType === "lost" ? "ของที่พบซึ่งอาจเป็นของคุณ" : "รายงานของหายที่อาจตรงกัน"}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          คะแนนคำนวณจากประเภท สี สถานที่ และวันที่ เป็นเพียงคำแนะนำ ไม่ได้ยืนยันว่าเป็นเจ้าของจริง
        </p>
      </div>
      {matches.length === 0 ? (
        <div className="card p-6 text-sm text-slate-600">ยังไม่มีรายงานที่ใกล้เคียง ระบบจะแสดงที่นี่เมื่อมีคนแจ้งเข้ามา</div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {matches.map(({ item, score, level, reasons }) => (
            <li key={item.id}>
              <Link href={`/items/${item.id}`} className="card flex gap-4 p-3 transition-[box-shadow,transform] duration-200 hover:shadow-md active:scale-[0.99] motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-accent">
                <ItemImage item={item} className="size-20 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${LEVEL[level].className}`}>{LEVEL[level].text}</span>
                    <span className="text-lg font-semibold text-brand">{score}%</span>
                  </div>
                  <p className="truncate font-medium text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-500">{th(item.location)} · {formatDate(item.event_date)}</p>
                  {reasons.length > 0 && <p className="text-xs text-slate-500">ตรงกัน: {reasons.map((r) => REASON[r]).join(", ")}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
