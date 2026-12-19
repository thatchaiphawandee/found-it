import type { Metadata } from "next";
import Link from "next/link";
import { HandHeart, LockKeyhole, PackageCheck, PackageSearch, type LucideIcon } from "lucide-react";
import { ProfileForm } from "@/components/forms/ProfileForm";
import { requireUser } from "@/lib/auth";
import { getMyClaims, getMyItems } from "@/lib/items";

export const metadata: Metadata = { title: "โปรไฟล์" };

// First letter for the avatar. Thai leading vowels (เ แ โ ใ ไ) are skipped so
// "เมธี" shows ม, not เ.
const initial = (name: string, email: string) =>
  (name.match(/[ก-ฮA-Za-z0-9]/)?.[0] ?? email[0] ?? "?").toUpperCase();

export default async function ProfilePage() {
  const user = await requireUser("/profile");
  const [items, claims] = await Promise.all([getMyItems(user.id), getMyClaims()]);
  const returned =
    items.filter(({ item }) => item.status === "returned").length +
    claims.filter((c) => c.status === "returned").length;
  const isAdmin = user.role === "admin";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Who you are */}
      <section className="card relative flex flex-col items-center gap-4 overflow-hidden px-6 pb-8 pt-16 text-center sm:flex-row sm:items-end sm:pt-20 sm:text-left">
        <span className="absolute inset-x-0 top-0 h-20 bg-pink-100 sm:h-24" aria-hidden />
        <span className="tag-hole absolute right-6 top-6" aria-hidden />
        <span className="relative grid size-24 shrink-0 place-items-center rounded-full bg-brand text-4xl font-semibold text-white shadow-lg ring-4 ring-surface" aria-hidden>
          {initial(user.full_name, user.email)}
        </span>
        <div className="relative min-w-0 space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{user.full_name || "ยังไม่ได้ตั้งชื่อ"}</h1>
          <p className="break-all text-sm text-slate-600">{user.email}</p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 sm:justify-start">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${isAdmin ? "bg-pink-200 text-pink-900" : "bg-sky-100 text-sky-900"}`}>
              {isAdmin ? "ผู้ดูแลระบบ" : "นักเรียน/บุคลากร"}
            </span>
            <span className="text-xs text-slate-500">
              สมาชิกตั้งแต่ {new Date(user.created_at).toLocaleDateString("th-TH", { dateStyle: "long" })}
            </span>
          </div>
        </div>
      </section>

      {/* What you've done, each tile opens its list */}
      <section aria-label="กิจกรรมของฉัน" className="grid grid-cols-3 gap-3">
        <StatTile href="/my-items" icon={PackageSearch} value={items.length} label="ของที่ฉันแจ้ง" tone="pink" />
        <StatTile href="/my-claims" icon={HandHeart} value={claims.length} label="คำขอรับของ" tone="sky" />
        <StatTile href="/my-items" icon={PackageCheck} value={returned} label="ได้คืนเจ้าของ" tone="emerald" />
      </section>

      {/* Edit */}
      <section className="card space-y-4 p-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">ข้อมูลของฉัน</h2>
          <p className="mt-1 text-sm text-slate-600">ผู้พบหรือผู้ขอรับของจะเห็นชื่อนี้</p>
        </div>
        <ProfileForm fullName={user.full_name} />
        <p className="flex items-start gap-2 rounded-xl bg-sky-50 p-3 text-sm text-sky-900">
          <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden />
          อีเมลของคุณจะเปิดเผยให้อีกฝ่ายเห็นหลังอนุมัติคำขอแล้วเท่านั้น
        </p>
      </section>
    </div>
  );
}

const TONES = {
  pink: "bg-pink-100 text-pink-800",
  sky: "bg-sky-100 text-sky-800",
  emerald: "bg-emerald-100 text-emerald-800",
};

function StatTile(props: { href: string; icon: LucideIcon; value: number; label: string; tone: keyof typeof TONES }) {
  const Icon = props.icon;
  return (
    <Link
      href={props.href}
      className="card flex flex-col items-center gap-2 p-3 text-center transition-[box-shadow,transform] sm:p-4 duration-200 hover:shadow-md active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-accent motion-reduce:active:scale-100"
    >
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${TONES[props.tone]}`}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block text-2xl font-semibold text-slate-900">{props.value.toLocaleString("th-TH")}</span>
        <span className="block text-xs text-slate-600 sm:text-sm">{props.label}</span>
      </span>
    </Link>
  );
}
