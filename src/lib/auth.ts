import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

// The one place pages ask "who is signed in?". getUser() checks the token with
// Supabase Auth, so a forged cookie is rejected. cache() = one lookup per request
// even though the navbar and the page both ask.
export const getCurrentUser = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return data;
});

export async function requireUser(next: string): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

// Admin pages answer 404 to everyone else, so they don't even reveal they exist.
// The database checks is_admin() again on every admin action.
export async function requireAdmin(): Promise<Profile> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") notFound();
  return user;
}

export async function getUnreadCount(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase.from("notifications").select("*", { count: "exact", head: true })
    .eq("user_id", userId).eq("is_read", false);
  return count ?? 0;
}
