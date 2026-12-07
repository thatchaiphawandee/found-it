import { Check, PackageCheck, X } from "lucide-react";
import { confirmReturn, reviewClaim } from "@/app/items/actions";
import type { ItemClaim } from "@/types/database";
import { ClaimBadge } from "./ItemCard";
import { SubmitButton } from "@/components/ui/SubmitButton";

const when = (iso: string) => new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });

// The finder's view of claims on their found item. Only claims with the right
// answer can be approved; wrong guesses are listed as a count, for awareness.
export function ClaimReview({ itemId, claims }: { itemId: string; claims: ItemClaim[] }) {
  const real = claims.filter((c) => c.verified);
  const wrongGuesses = claims.length - real.length;

  return (
    <section className="card space-y-4 p-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">คำขอรับของ</h2>
        <p className="mt-1 text-sm text-slate-600">
          ทุกคำขอด้านล่างตอบคำถามยืนยันถูกแล้ว แต่คำตอบถูกไม่ได้พิสูจน์ตัวตน 100%
          ลองถามรายละเอียดเพิ่มก่อนส่งของคืน
        </p>
      </div>

      {real.length === 0 && <p className="text-sm text-slate-600">ยังไม่มีคำขอ</p>}

      <ul className="space-y-3">
        {real.map((c) => (
          <li key={c.id} className="space-y-3 rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-slate-900">{c.claimant_name || "ผู้ใช้"}</p>
              <ClaimBadge status={c.status} />
            </div>
            {c.message && <p className="whitespace-pre-line text-sm text-slate-700">“{c.message}”</p>}
            <p className="text-xs text-slate-500">ส่งเมื่อ {when(c.created_at)}</p>
            {c.claimant_email && (
              <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
                ติดต่อนัดส่งของได้ที่ <a href={`mailto:${c.claimant_email}`} className="font-medium underline">{c.claimant_email}</a>
              </p>
            )}

            {c.status === "pending" && (
              <form action={reviewClaim} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="item_id" value={itemId} />
                <SubmitButton name="decision" value="approve" className="btn-primary" pendingText="กำลังอนุมัติ…"><Check className="size-4" aria-hidden />อนุมัติ</SubmitButton>
                <SubmitButton name="decision" value="reject" className="btn-secondary" pendingText="กำลังปฏิเสธ…"><X className="size-4" aria-hidden />ปฏิเสธ</SubmitButton>
              </form>
            )}
            {c.status === "approved" && (
              <form action={confirmReturn}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="item_id" value={itemId} />
                <SubmitButton className="btn-primary" pendingText="กำลังบันทึก…"><PackageCheck className="size-4" aria-hidden />ยืนยันว่าส่งของคืนแล้ว</SubmitButton>
                <p className="mt-2 text-xs text-slate-500">กดหลังจากส่งของให้เจ้าของถึงมือแล้วเท่านั้น</p>
              </form>
            )}
          </li>
        ))}
      </ul>

      {wrongGuesses > 0 && (
        <p className="text-xs text-slate-500">มีการตอบคำถามผิด {wrongGuesses} ครั้ง ระบบไม่ส่งคำขอเหล่านี้ให้คุณ</p>
      )}
    </section>
  );
}
