import type { Metadata } from "next";
import Link from "next/link";
import { Check, PackageCheck, PackagePlus, QrCode, RotateCcw, Search, Trash2, X } from "lucide-react";
import { ClaimBadge, ItemImage, StatusBadge, TypeBadge, formatDate } from "@/components/items/ItemCard";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { getAdminClaims, getAdminItems, getAdminStats, getAdminUsers, getAllowedDomain, getOfficeDesk, getSuspicious, type AdminClaim } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import { th } from "@/lib/constants";
import type { OfficeClaim } from "@/types/database";
import { deleteItem, officeReturn, officeReview, receiveItem, resetAttempts, setDomain, setItemStatus, setRole } from "./actions";

export const metadata: Metadata = { title: "ผู้ดูแลระบบ" };

const TABS = [
  { id: "office", label: "ห้องปกครอง" },
  { id: "overview", label: "ภาพรวม" },
  { id: "items", label: "รายงาน" },
  { id: "claims", label: "คำขอ" },
  { id: "users", label: "ผู้ใช้" },
  { id: "settings", label: "ตั้งค่า" },
] as const;

const when = (iso: string) => new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const admin = await requireAdmin();
  const { tab: rawTab, error, status, code } = await searchParams;
  const tab = TABS.some((t) => t.id === rawTab) ? (rawTab as string) : "office";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">ผู้ดูแลระบบ</h1>
        <p className="mt-1 text-slate-600">จัดการรายงาน คำขอ และผู้ใช้ทั้งหมด</p>
      </div>
      <nav aria-label="ส่วนของผู้ดูแลระบบ" className="flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none]">
        {TABS.map((t) => (
          <Link key={t.id} href={`/admin?tab=${t.id}`} aria-current={tab === t.id ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${tab === t.id ? "border-brand text-brand" : "border-transparent text-slate-600 hover:text-slate-900"}`}>
            {t.label}
          </Link>
        ))}
      </nav>
      {typeof error === "string" && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p>}

      {tab === "office" && <Office code={typeof code === "string" ? code.trim().toUpperCase() : ""} />}
      {tab === "overview" && <Overview />}
      {tab === "items" && <Items status={typeof status === "string" ? status : ""} />}
      {tab === "claims" && <Claims />}
      {tab === "users" && <Users adminId={admin.id} />}
      {tab === "settings" && <Settings />}
    </div>
  );
}

// The desk a teacher keeps open: log items in, check claims, hand things back.
async function Office({ code }: { code: string }) {
  const desk = await getOfficeDesk();
  const handBack = code ? desk.toHandBack.filter((c) => c.pickup_code === code) : desk.toHandBack;
  const stats = [
    { label: "รอรับเข้า", value: desk.incoming.length },
    { label: "คำขอรอตรวจ", value: desk.toReview.length },
    { label: "รอมารับ", value: desk.toHandBack.length },
    { label: "ของในห้องปกครอง", value: desk.heldCount },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <dl className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="card p-4">
              <dt className="text-sm text-slate-600">{s.label}</dt>
              <dd className="text-2xl font-semibold text-brand">{s.value}</dd>
            </div>
          ))}
        </dl>
        <Link href="/admin/qr" className="btn-secondary"><QrCode className="size-4" aria-hidden />พิมพ์ QR ติดโต๊ะ</Link>
      </div>

      {/* 1. Hand back: the most common thing at the desk, so it comes first */}
      <section aria-labelledby="handback" className="space-y-3">
        <h2 id="handback" className="text-xl font-semibold text-slate-900">คืนของ</h2>
        <form className="flex max-w-md gap-2" role="search">
          <input type="hidden" name="tab" value="office" />
          <label htmlFor="code" className="sr-only">รหัสรับของ</label>
          <input id="code" name="code" defaultValue={code} className="input h-11 font-mono uppercase tracking-widest" placeholder="รหัสรับของ 6 ตัว" maxLength={6} autoComplete="off" />
          <button className="btn-primary h-11"><Search className="size-4" aria-hidden />หา</button>
          {code && <Link href="/admin?tab=office" className="btn-secondary h-11">ล้าง</Link>}
        </form>
        {handBack.length === 0 ? (
          <p className="card p-6 text-sm text-slate-600">{code ? `ไม่พบรหัส ${code} ในของที่รอมารับ` : "ยังไม่มีของที่รอมารับ"}</p>
        ) : (
          <ul className="space-y-2">
            {handBack.map((c) => (
              <OfficeRow key={c.claim_id} claim={c}>
                <p className="text-sm">รหัส <b className="font-mono tracking-widest">{c.pickup_code}</b> · ตรวจบัตรนักเรียนให้ตรงกับชื่อก่อนส่งของ</p>
                <form action={officeReturn}>
                  <input type="hidden" name="id" value={c.claim_id} />
                  <SubmitButton className="btn-primary" pendingText="กำลังบันทึก…"><PackageCheck className="size-4" aria-hidden />ส่งของคืนแล้ว</SubmitButton>
                </form>
              </OfficeRow>
            ))}
          </ul>
        )}
      </section>

      {/* 2. Claims to check */}
      <section aria-labelledby="review" className="space-y-3">
        <h2 id="review" className="text-xl font-semibold text-slate-900">คำขอรอตรวจ</h2>
        <p className="text-sm text-slate-600">เทียบคำตอบของผู้ขอกับที่ผู้พบตั้งไว้ ถ้าใกล้เคียงกันก็อนุมัติได้ อนุมัติแล้วนักเรียนจะได้รหัสไว้มารับของ</p>
        {desk.toReview.length === 0 ? <p className="card p-6 text-sm text-slate-600">ไม่มีคำขอรอตรวจ</p> : (
          <ul className="space-y-2">
            {desk.toReview.map((c) => (
              <OfficeRow key={c.claim_id} claim={c}>
                <AnswerCheck claim={c} />
                {c.message && <p className="rounded-lg bg-slate-50 p-2 text-sm text-slate-700">“{c.message}”</p>}
                <form action={officeReview} className="flex gap-2">
                  <input type="hidden" name="id" value={c.claim_id} />
                  <SubmitButton name="decision" value="approve" className="btn-primary" pendingText="กำลังอนุมัติ…"><Check className="size-4" aria-hidden />อนุมัติ</SubmitButton>
                  <SubmitButton name="decision" value="reject" className="btn-secondary" pendingText="กำลังปฏิเสธ…"><X className="size-4" aria-hidden />ปฏิเสธ</SubmitButton>
                </form>
              </OfficeRow>
            ))}
          </ul>
        )}
      </section>

      {/* 3. Items students say they brought */}
      <section aria-labelledby="incoming" className="space-y-3">
        <h2 id="incoming" className="text-xl font-semibold text-slate-900">รอรับเข้าห้องปกครอง</h2>
        <p className="text-sm text-slate-600">นักเรียนกรอกฟอร์มแล้ว กดรับเข้าเมื่อเห็นของจริงบนโต๊ะ ถ้าไม่มีของมาส่งจริง ลบได้ที่แท็บรายงาน</p>
        {desk.incoming.length === 0 ? <p className="card p-6 text-sm text-slate-600">ไม่มีของรอรับเข้า</p> : (
          <ul className="space-y-2">
            {desk.incoming.map((it) => (
              <li key={it.id} className="card flex flex-wrap items-center gap-4 p-4">
                <ItemImage item={it} className="size-16 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <Link href={`/items/${it.id}`} className="font-medium text-slate-900 hover:text-accent">{it.title}</Link>
                  <p className="text-xs text-slate-500">{th(it.category)} · {th(it.color)} · พบที่ {th(it.location)} · แจ้งเมื่อ {when(it.created_at)}</p>
                </div>
                <form action={receiveItem}>
                  <input type="hidden" name="id" value={it.id} />
                  <SubmitButton className="btn-primary" pendingText="กำลังบันทึก…"><PackagePlus className="size-4" aria-hidden />รับเข้าแล้ว</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// The answer is evidence for the teacher, not a gate: show both so near misses
// ("navy" for "dark blue") can be judged, and ask more in person if unsure.
function AnswerCheck({ claim: c }: { claim: OfficeClaim }) {
  return (
    <div className="space-y-1 rounded-lg border border-slate-200 p-3 text-sm">
      <p>
        {c.verified
          ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">ตอบตรง</span>
          : <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">ตอบไม่ตรง ตรวจเพิ่มตอนมารับ</span>}
      </p>
      {c.secret_question && <p className="text-slate-600">คำถาม: {c.secret_question}</p>}
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-slate-500">ผู้พบตั้งไว้</dt><dd className="font-medium text-slate-900">{c.secret_answer ?? "ไม่มีบันทึก (แจ้งก่อนระบบเก็บคำตอบ)"}</dd>
        <dt className="text-slate-500">ผู้ขอตอบว่า</dt><dd className="font-medium text-slate-900">{c.claimant_answer ?? "ไม่มีบันทึก"}</dd>
      </dl>
    </div>
  );
}

function OfficeRow({ claim: c, children }: { claim: OfficeClaim; children: React.ReactNode }) {
  return (
    <li className="card flex flex-wrap items-start gap-4 p-4">
      <ItemImage item={{ image_url: c.item_image_url, title: c.item_title }} className="size-16 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <Link href={`/items/${c.item_id}`} className="font-medium text-slate-900 hover:text-accent">{c.item_title}</Link>
          {c.custody === "office_pending" && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">ยังไม่รับเข้า</span>}
          <p className="text-sm text-slate-700">{c.claimant_name || "ผู้ใช้"} <span className="text-slate-500">({c.claimant_email})</span></p>
          <p className="text-xs text-slate-500">ขอเมื่อ {when(c.claimed_at)}</p>
        </div>
        {children}
      </div>
    </li>
  );
}

async function Overview() {
  const [stats, claims, suspicious] = await Promise.all([getAdminStats(), getAdminClaims(8), getSuspicious()]);
  const cards = [
    { label: "ผู้ใช้ทั้งหมด", value: stats.users },
    { label: "แจ้งของหาย", value: stats.lost },
    { label: "แจ้งพบของ", value: stats.found },
    { label: "คืนเจ้าของแล้ว", value: stats.returned },
    { label: "คำขอรอตรวจสอบ", value: stats.pendingClaims },
  ];
  return (
    <div className="space-y-8">
      <section aria-label="สถิติ" className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <p className="text-sm text-slate-600">{c.label}</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight text-slate-900">{c.value}</p>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-900">กิจกรรมน่าสงสัย</h2>
        <p className="text-sm text-slate-600">ผู้ใช้ที่ตอบคำถามยืนยันผิดตั้งแต่ 2 ครั้งขึ้นไปกับของชิ้นเดียวกัน อาจเป็นคนเดาสุ่ม หรือเจ้าของตัวจริงที่จำไม่ได้ ถ้าตรวจสอบแล้วว่าเป็นเจ้าของจริง ให้รีเซ็ตเพื่อให้ตอบใหม่ได้</p>
        {suspicious.length === 0 ? <p className="card p-6 text-sm text-slate-600">ไม่พบกิจกรรมน่าสงสัย</p> : (
          <ul className="space-y-2">
            {suspicious.map(({ claim: c, wrong }) => (
              <li key={`${c.claimant_id}:${c.item_id}`} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="text-sm">
                  <p className="font-medium text-slate-900">{c.claimant?.full_name || "ผู้ใช้"} <span className="font-normal text-slate-500">({c.claimant?.email})</span></p>
                  <p className="text-slate-600">ตอบผิด {wrong} ครั้ง · <Link href={`/items/${c.item_id}`} className="text-accent hover:underline">{c.item?.title}</Link></p>
                </div>
                <form action={resetAttempts}>
                  <input type="hidden" name="claimant_id" value={c.claimant_id} />
                  <input type="hidden" name="item_id" value={c.item_id} />
                  <button className="btn-secondary"><RotateCcw className="size-4" aria-hidden />รีเซ็ตจำนวนครั้ง</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-900">กิจกรรมล่าสุด</h2>
        <ClaimTable claims={claims} />
      </section>
    </div>
  );
}

async function Items({ status }: { status: string }) {
  const items = await getAdminItems(status || undefined);
  const filters = [["", "ทั้งหมด"], ["active", "เปิดอยู่"], ["pending", "รอส่งคืน"], ["returned", "คืนแล้ว"], ["closed", "ปิดแล้ว"]];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {filters.map(([v, label]) => (
          <Link key={v} href={`/admin?tab=items${v ? `&status=${v}` : ""}`}
            className={`rounded-full px-3 py-1 text-sm ${status === v ? "bg-brand text-white" : "bg-surface text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"}`}>
            {label}
          </Link>
        ))}
      </div>
      {items.length === 0 ? <p className="card p-6 text-sm text-slate-600">ไม่มีรายงาน</p> : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2"><TypeBadge type={item.type} /><StatusBadge status={item.status} /></div>
                <Link href={`/items/${item.id}`} className="block truncate font-medium text-slate-900 hover:text-accent">{item.title}</Link>
                <p className="text-xs text-slate-500">{th(item.category)} · {th(item.location)} · {formatDate(item.event_date)}</p>
              </div>
              <div className="flex gap-2">
                {(item.status === "active" || item.status === "closed") && (
                  <form action={setItemStatus}>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="status" value={item.status === "active" ? "closed" : "active"} />
                    <button className="btn-secondary">{item.status === "active" ? "ปิดรายงาน" : "เปิดอีกครั้ง"}</button>
                  </form>
                )}
                <form action={deleteItem}>
                  <input type="hidden" name="id" value={item.id} />
                  <button className="btn-secondary text-red-700 hover:bg-red-50" aria-label={`ลบ ${item.title}`}><Trash2 className="size-4" aria-hidden />ลบ</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-slate-500">การลบจะลบคำขอ คำถามยืนยัน และรูปของรายงานนั้นด้วย และกู้คืนไม่ได้</p>
    </div>
  );
}

async function Claims() {
  const claims = await getAdminClaims();
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">กดชื่อของเพื่อเปิดหน้ารายงาน ผู้ดูแลระบบอนุมัติ ปฏิเสธ หรือยืนยันการส่งคืนแทนผู้พบได้ในกรณีมีข้อพิพาท</p>
      <ClaimTable claims={claims} />
    </div>
  );
}

function ClaimTable({ claims }: { claims: AdminClaim[] }) {
  if (claims.length === 0) return <p className="card p-6 text-sm text-slate-600">ยังไม่มีคำขอ</p>;
  return (
    <ul className="space-y-2">
      {claims.map((c) => (
        <li key={c.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <div className="min-w-0">
            <Link href={`/items/${c.item_id}`} className="font-medium text-slate-900 hover:text-accent">{c.item?.title ?? "รายงานที่ถูกลบ"}</Link>
            <p className="text-slate-600">{c.claimant?.full_name || "ผู้ใช้"} · {c.verified ? "ตอบถูก" : "ตอบผิด"} · {when(c.created_at)}</p>
          </div>
          <ClaimBadge status={c.status} />
        </li>
      ))}
    </ul>
  );
}

async function Users({ adminId }: { adminId: string }) {
  const users = await getAdminUsers();
  return (
    <ul className="space-y-2">
      {users.map((u) => (
        <li key={u.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <div className="min-w-0">
            <p className="font-medium text-slate-900">{u.full_name || "ไม่ระบุชื่อ"} {u.role === "admin" && <span className="ml-1 rounded-full bg-brand px-2 py-0.5 text-xs text-white">ผู้ดูแล</span>}</p>
            <p className="break-all text-slate-600">{u.email} · สมัคร {new Date(u.created_at).toLocaleDateString("th-TH", { dateStyle: "medium" })}</p>
          </div>
          {u.id !== adminId && (
            <form action={setRole}>
              <input type="hidden" name="id" value={u.id} />
              <input type="hidden" name="role" value={u.role === "admin" ? "student" : "admin"} />
              <button className="btn-secondary">{u.role === "admin" ? "ถอดสิทธิ์ผู้ดูแล" : "ตั้งเป็นผู้ดูแล"}</button>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}

async function Settings() {
  const domain = await getAllowedDomain();
  return (
    <section className="card max-w-xl space-y-4 p-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">จำกัดการสมัครด้วยอีเมลโรงเรียน</h2>
        <p className="mt-1 text-sm text-slate-600">ใส่โดเมนอีเมลของโรงเรียน เช่น <code>school.ac.th</code> แล้วจะสมัครได้เฉพาะอีเมลนั้น เว้นว่างเพื่อให้ทุกอีเมลสมัครได้ ฐานข้อมูลเป็นตัวบังคับกฎนี้ จึงข้ามจากหน้าเว็บไม่ได้</p>
      </div>
      <form action={setDomain} className="flex flex-wrap gap-2">
        <label htmlFor="domain" className="sr-only">โดเมนอีเมล</label>
        <input id="domain" name="domain" defaultValue={domain ?? ""} className="input flex-1" placeholder="school.ac.th (เว้นว่าง = ไม่จำกัด)" />
        <button className="btn-primary">บันทึก</button>
      </form>
      <p className="text-sm text-slate-700">ตอนนี้: {domain ? <>สมัครได้เฉพาะ <strong>@{domain}</strong></> : "ทุกอีเมลสมัครได้"}</p>
    </section>
  );
}
