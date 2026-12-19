import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Landmark, MapPin, Palette, Pencil, Tag } from "lucide-react";
import { ClaimBox } from "@/components/items/ClaimBox";
import { ClaimReview } from "@/components/items/ClaimReview";
import { CustodyBadge, ItemImage, StatusBadge, TypeBadge, formatDate, tagNo } from "@/components/items/ItemCard";
import { receiveItem } from "@/app/admin/actions";
import { MatchList } from "@/components/items/MatchList";
import { getCurrentUser } from "@/lib/auth";
import { th } from "@/lib/constants";
import { getItem, getItemClaims, getMatchCandidates, getMyClaimState, getSecretQuestion } from "@/lib/items";
import { findMatches } from "@/lib/matching";
import type { Item, Profile } from "@/types/database";

export async function generateMetadata({ params }: PageProps<"/items/[id]">): Promise<Metadata> {
  const item = await getItem((await params).id);
  return { title: item?.title ?? "ไม่พบของชิ้นนี้" };
}

export default async function ItemPage({ params, searchParams }: PageProps<"/items/[id]">) {
  const [item, user, { error }] = await Promise.all([getItem((await params).id), getCurrentUser(), searchParams]);
  if (!item) notFound();
  const isOwner = user?.id === item.user_id;
  const isAdmin = user?.role === "admin";
  const atOffice = item.type === "found" && item.custody !== "finder";
  const matches = item.status === "active" ? findMatches(item, await getMatchCandidates(item)) : [];

  const facts = [
    { icon: Tag, label: "ประเภท", value: th(item.category) },
    { icon: Palette, label: "สี", value: th(item.color) },
    { icon: MapPin, label: "สถานที่", value: th(item.location) },
    { icon: CalendarDays, label: item.type === "lost" ? "วันที่หาย" : "วันที่พบ", value: formatDate(item.event_date) },
  ];

  return (
    <div className="space-y-8">
      <Link href="/explore" className="-my-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> กลับไปหน้าค้นหา
      </Link>
      {typeof error === "string" && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p>}

      <article className="card relative grid overflow-hidden md:grid-cols-2">
        <span className={`absolute inset-x-0 top-0 z-10 h-1.5 ${item.type === "lost" ? "bg-school-pink" : "bg-school-blue"}`} aria-hidden />
        <div className="p-3 md:pr-0">
          <ItemImage item={item} className="aspect-[4/3] w-full rounded-xl md:aspect-auto md:h-full md:min-h-80" />
        </div>
        <div className="relative space-y-6 p-6 sm:p-8">
          <span className="tag-hole absolute right-6 top-6 hidden sm:block" aria-hidden />
          <div className="space-y-3">
            <p className="font-mono text-xs tracking-widest text-slate-400">ป้าย {tagNo(item.id)}</p>
            <div className="flex flex-wrap gap-2"><TypeBadge type={item.type} /><StatusBadge status={item.status} />{item.status === "active" && <CustodyBadge custody={item.custody} />}</div>
            <h1 className="text-balance text-4xl font-semibold tracking-tight text-slate-900">{item.title}</h1>
            {item.description && <p className="whitespace-pre-line text-slate-700">{item.description}</p>}
          </div>
          <dl className="grid grid-cols-2 gap-4">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="flex items-center gap-1 text-xs font-medium text-slate-500"><f.icon className="size-3.5" aria-hidden />{f.label}</dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">{f.value}</dd>
              </div>
            ))}
          </dl>
          {atOffice && item.status !== "returned" && item.status !== "closed" && (
            <div className="flex gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
              <Landmark className="size-5 shrink-0" aria-hidden />
              <div className="space-y-2">
                <p>
                  {item.custody === "office"
                    ? "ของชิ้นนี้อยู่ที่ห้องปกครอง"
                    : "ผู้พบกำลังนำของไปส่งห้องปกครอง รอครูยืนยันว่ารับของแล้ว"}
                  {" "}ถ้าเป็นของคุณ ส่งคำขอด้านล่าง เมื่อครูอนุมัติแล้วให้ไปรับที่ห้องปกครองพร้อมบัตรนักเรียน
                </p>
                {isAdmin && item.custody === "office_pending" && (
                  <form action={receiveItem}>
                    <input type="hidden" name="id" value={item.id} />
                    <button className="btn-primary">รับของเข้าห้องปกครองแล้ว</button>
                  </form>
                )}
              </div>
            </div>
          )}
          {isOwner ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-slate-600">
                คุณเป็นผู้แจ้งรายการนี้{atOffice && " ครูห้องปกครองเป็นคนตรวจคำขอและคืนของ"}
              </p>
              {item.status === "active" && (
                <Link href={`/items/${item.id}/edit`} className="btn-secondary"><Pencil className="size-4" aria-hidden />แก้ไข</Link>
              )}
            </div>
          ) : (
            !atOffice && (
              <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                แจ้งโดยสมาชิกของโรงเรียน ข้อมูลติดต่อจะเปิดเผยหลังผู้พบอนุมัติคำขอเท่านั้น
              </p>
            )
          )}
          <ClaimSection item={item} user={user} isOwner={isOwner} />
        </div>
      </article>

      {/* Office items are reviewed by staff only; the database enforces the same rule. */}
      {item.type === "found" && (isAdmin || (isOwner && !atOffice)) && <ClaimReview itemId={item.id} claims={await getItemClaims(item.id)} />}
      {item.status === "active" && <MatchList matches={matches} forType={item.type} />}
    </div>
  );
}

// What a visitor sees about claiming a found item, depending on who they are.
async function ClaimSection({ item, user, isOwner }: { item: Item; user: Profile | null; isOwner: boolean }) {
  if (item.type !== "found" || isOwner) return null;
  if (item.status !== "active") {
    return <p className="text-sm text-slate-600">ของชิ้นนี้ไม่ได้เปิดรับคำขอแล้ว</p>;
  }
  if (!user) {
    return (
      <Link href={`/login?next=/items/${item.id}`} className="btn-primary">เข้าสู่ระบบเพื่อขอรับของชิ้นนี้</Link>
    );
  }

  const [question, mine] = await Promise.all([getSecretQuestion(item.id), getMyClaimState(item.id, user.id)]);
  if (mine.status === "pending") {
    return <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">คุณส่งคำขอแล้ว กำลังรอ{item.custody === "finder" ? "ผู้พบ" : "ครูห้องปกครอง"}ตรวจสอบ <Link href="/my-claims" className="font-medium underline">ดูคำขอของฉัน</Link></p>;
  }
  if (mine.attempts >= 3) {
    return <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">คุณตอบครบ 3 ครั้งแล้ว หากเป็นของคุณจริง กรุณาติดต่อห้องปกครอง</p>;
  }
  if (!question) return null;
  return <ClaimBox itemId={item.id} question={question} attemptsLeft={3 - mine.attempts} />;
}
