"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

// RLS limits both updates to the caller's own notifications, and only is_read may change.

export async function openNotification(form: FormData) {
  const id = String(form.get("id") ?? "");
  const link = String(form.get("link") ?? "");
  if (!isUuid(id) || !(await getCurrentUser())) return;
  const supabase = await createClient();
  await supabase.from("notifications").update({ is_read: true }).eq("id", id);
  revalidatePath("/", "layout"); // refresh the unread badge
  redirect(link.startsWith("/") && !link.startsWith("//") ? link : "/notifications");
}

export async function markAllRead() {
  const user = await getCurrentUser();
  if (!user) return;
  const supabase = await createClient();
  await supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false);
  revalidatePath("/", "layout");
}
