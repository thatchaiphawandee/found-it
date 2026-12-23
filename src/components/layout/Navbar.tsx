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
    <header className="print:hidden sticky top-0 z-40 bg-ground">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-4 sm:gap-x-6 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-slate-900">
          <TagMark className="size-7" />
          <span className="text-lg font-medium">FOUND IT</span>
        </Link>
        <nav aria-label="เมนูหลัก" className="order-3 flex w-full gap-1 overflow-x-auto [scrollbar-width:none] lg:order-none lg:w-auto">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-xl px-3 py-2 text-sm text-slate-600 transition-colors hover:text-slate-900">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <Link href="/notifications" className="relative rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100" aria-label={unread ? `การแจ้งเตือน ยังไม่ได้อ่าน ${unread} รายการ` : "การแจ้งเตือน"}>
                <Bell className="size-5" aria-hidden />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-medium text-white">{unread > 9 ? "9+" : unread}</span>
                )}
              </Link>
              <Link href="/profile" className="flex items-center gap-1 rounded-xl p-2 text-sm text-slate-600 transition-colors hover:bg-slate-100" aria-label="โปรไฟล์">
                <UserRound className="size-5" aria-hidden />
                <span className="hidden max-w-32 truncate sm:inline">{user.full_name || user.email}</span>
              </Link>
              <form action={signOut}>
                <button className="btn px-3 text-slate-600 hover:text-slate-900" type="submit" aria-label="ออกจากระบบ">
                  <LogOut className="size-4" aria-hidden /><span className="hidden sm:inline">ออกจากระบบ</span>
                </button>
              </form>
            </>
          ) : (
            <Link href="/login" className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-slate-900 underline-offset-4 hover:underline">เข้าสู่ระบบ</Link>
          )}
        </div>
      </div>
    </header>
  );
}
