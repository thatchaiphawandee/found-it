import type { Metadata } from "next";
import Link from "next/link";
import { ProfileForm } from "@/components/forms/ProfileForm";
import { requireUser } from "@/lib/auth";
import { getMyClaims, getMyItems } from "@/lib/items";

export const metadata: Metadata = { title: "โปรไฟล์" };

export default async function ProfilePage() {
  const user = await requireUser("/profile");
  const [items, claims] = await Promise.all([getMyItems(user.id), getMyClaims()]);
  const returned =
    items.filter(({ item }) => item.status === "returned").length +
    claims.filter((c) => c.status === "returned").length;
  const isAdmin = user.role === "admin";

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">{user.full_name || "ยังไม่ได้ตั้งชื่อ"}</h1>
        <p className="mt-1 break-all text-slate-600">{user.email}</p>
        <p className="mt-1 text-sm text-slate-600">
          {isAdmin ? "ผู้ดูแลระบบ" : "นักเรียน/บุคลากร"} สมาชิกตั้งแต่ {new Date(user.created_at).toLocaleDateString("th-TH", { dateStyle: "long" })}
        </p>
      </header>

      <nav aria-label="กิจกรรมของฉัน" className="rows">
        <Tally href="/my-items" value={items.length} label="ของที่ฉันแจ้ง" />
        <Tally href="/my-claims" value={claims.length} label="คำขอรับของ" />
        <Tally href="/my-items" value={returned} label="ได้คืนเจ้าของแล้ว" />
      </nav>

      {/* Edit */}
      <section className="space-y-4 pt-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">ข้อมูลของฉัน</h2>
          <p className="mt-1 text-sm text-slate-600">ผู้พบหรือผู้ขอรับของจะเห็นชื่อนี้</p>
        </div>
        <ProfileForm fullName={user.full_name} />
        <p className="text-sm text-slate-600">
          อีเมลของคุณจะเปิดเผยให้อีกฝ่ายเห็นหลังอนุมัติคำขอแล้วเท่านั้น
        </p>
      </section>
    </div>
  );
}

function Tally(props: { href: string; value: number; label: string }) {
  return (
    <Link href={props.href} className="group flex items-baseline justify-between py-4 focus-visible:outline-2 focus-visible:outline-accent">
      <span className="text-lg text-slate-900 decoration-2 underline-offset-4 group-hover:underline">{props.label}</span>
      <span className="text-2xl font-semibold tabular-nums text-slate-900">{props.value.toLocaleString("th-TH")}</span>
    </Link>
  );
}
