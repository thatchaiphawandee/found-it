import Link from "next/link";
import { Bell, LogOut, UserRound } from "lucide-react";
import { getCurrentUser, getUnreadCount } from "@/lib/auth";
import { signOut } from "@/app/actions/auth";
import { ThemeToggle } from "./ThemeToggle";
import { TagMark } from "./Logo";

// Links appear only for pages this user may open. Hiding a link is convenience;
// each page and the database still check permissions themselves.
export async function Navbar() {
  const user = await getCurrentUser();
  const unread = user ? await getUnreadCount(user.id) : 0;
  const links = [
    { href: "/", label: "หน้าแรก" },
    { href: "/explore", label: "ค้นหาของ" },
    { href: "/report", label: "แจ้งของ" },
    ...(user ? [{ href: "/my-items", label: "รายการของฉัน" }, { href: "/my-claims", label: "คำขอของฉัน" }] : []),
    ...(user?.role === "admin" ? [{ href: "/admin", label: "ผู้ดูแลระบบ" }] : []),
  ];

  return (
    <header className="print:hidden sticky top-0 z-40 border-b border-slate-200/80 bg-surface/80 shadow-[0_1px_0_rgb(255_255_255/0.6)_inset,0_6px_20px_-14px_rgb(60_40_20/0.35)] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-slate-900">
          <TagMark className="size-9 drop-shadow-[0_3px_6px_rgb(176_48_111/0.3)]" />
          <span className="leading-tight">
            <span className="block text-lg font-semibold tracking-wide">FOUND IT</span>
            <span className="block text-xs font-normal text-slate-600">สวนกุหลาบวิทยาลัย ธนบุรี</span>
          </span>
        </Link>
        <nav aria-label="เมนูหลัก" className="order-3 flex w-full gap-1 overflow-x-auto [scrollbar-width:none] lg:order-none lg:w-auto">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <Link href="/notifications" className="relative rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100" aria-label={unread ? `การแจ้งเตือน ยังไม่ได้อ่าน ${unread} รายการ` : "การแจ้งเตือน"}>
                <Bell className="size-5" aria-hidden />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-semibold text-white">{unread > 9 ? "9+" : unread}</span>
                )}
              </Link>
              <Link href="/profile" className="flex items-center gap-1 rounded-xl p-2 text-sm text-slate-600 transition-colors hover:bg-slate-100" aria-label="โปรไฟล์">
                <UserRound className="size-5" aria-hidden />
                <span className="hidden max-w-32 truncate sm:inline">{user.full_name || user.email}</span>
              </Link>
              <form action={signOut}>
                <button className="btn-secondary" type="submit" aria-label="ออกจากระบบ">
                  <LogOut className="size-4" aria-hidden /><span className="hidden sm:inline">ออกจากระบบ</span>
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-secondary">เข้าสู่ระบบ</Link>
              {/* Phones: sign-up is one tap away on the login page, so the bar stays one line */}
              <Link href="/register" className="btn-primary hidden sm:inline-flex">สมัครสมาชิก</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
