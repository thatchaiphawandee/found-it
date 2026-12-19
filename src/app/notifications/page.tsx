import type { Metadata } from "next";
import { Bell, CheckCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Notification } from "@/types/database";
import { markAllRead, openNotification } from "./actions";

export const metadata: Metadata = { title: "การแจ้งเตือน" };

export default async function NotificationsPage() {
  const user = await requireUser("/notifications");
  const supabase = await createClient();
  const { data } = await supabase.from("notifications").select("*")
    .eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
  const list: Notification[] = data ?? [];
  const unread = list.some((n) => !n.is_read);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-900">การแจ้งเตือน</h1>
          <p className="mt-1 text-slate-600">คำขอรับของ ผลการตรวจสอบ และการส่งคืน</p>
        </div>
        {unread && (
          <form action={markAllRead}>
            <button className="btn-secondary"><CheckCheck className="size-4" aria-hidden />อ่านทั้งหมดแล้ว</button>
          </form>
        )}
      </div>

      {list.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center text-sm text-slate-600">
          <Bell className="size-8 text-slate-400" aria-hidden />
          ยังไม่มีการแจ้งเตือน เมื่อมีคนขอรับของที่คุณพบ หรือคำขอของคุณมีความคืบหน้า จะแสดงที่นี่
        </div>
      ) : (
        <ul className="space-y-2">
          {list.map((n) => (
            <li key={n.id}>
              <form action={openNotification}>
                <input type="hidden" name="id" value={n.id} />
                <input type="hidden" name="link" value={n.link ?? ""} />
                <button className={`card w-full p-4 text-left transition-[box-shadow,transform] duration-200 hover:shadow-md active:scale-[0.99] motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-accent ${n.is_read ? "" : "border-sky-300 bg-sky-50"}`}>
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-medium text-slate-900">
                      {!n.is_read && <span className="mr-2 inline-block size-2 rounded-full bg-accent align-middle" aria-label="ยังไม่ได้อ่าน" />}
                      {n.title}
                    </span>
                    <time className="shrink-0 text-xs text-slate-500" dateTime={n.created_at}>
                      {new Date(n.created_at).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}
                    </time>
                  </span>
                  <span className="mt-1 block text-sm text-slate-600">{n.message}</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
