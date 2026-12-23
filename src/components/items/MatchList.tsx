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
        <p className="border-y border-slate-200 py-5 text-slate-600">ยังไม่มีของที่ใกล้เคียง ลองกลับมาดูใหม่ภายหลัง</p>
      ) : (
        <ul className="grid gap-x-10 border-b border-slate-200 sm:grid-cols-2 [&>li]:border-t [&>li]:border-slate-200">
          {matches.map(({ item, score, level, reasons }) => (
            <li key={item.id}>
              <Link href={`/items/${item.id}`} className="group flex gap-4 py-4 focus-visible:outline-2 focus-visible:outline-accent">
                <ItemImage item={item} className="size-20 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`chip ${LEVEL[level].className}`}>{LEVEL[level].text}</span>
                    <span className="text-sm font-semibold text-slate-700">ตรงกัน {score}%</span>
                  </div>
                  <p className="truncate font-semibold text-slate-900 decoration-2 underline-offset-4 group-hover:underline">{item.title}</p>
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
