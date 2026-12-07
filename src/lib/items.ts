import "server-only";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE } from "@/lib/constants";
import { MAX_DAYS_APART } from "@/lib/matching";
import { cleanSearch, isUuid } from "@/lib/validation";
import type { Item, ItemClaim, ItemType, MyClaim } from "@/types/database";

// All item reads live here so pages stay about layout. RLS still decides what each user may see.

const OPEN = ["active", "pending"]; // returned/closed reports drop off the public board

export async function getRecentItems(type: ItemType, limit = 4): Promise<Item[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("items").select("*")
    .eq("type", type).in("status", OPEN)
    .order("created_at", { ascending: false }).limit(limit);
  return data ?? [];
}

export async function getStats() {
  const supabase = await createClient();
  const head = { count: "exact", head: true } as const; // count rows, fetch none
  const [lost, waiting, returned] = await Promise.all([
    supabase.from("items").select("*", head).eq("type", "lost").eq("status", "active"),
    supabase.from("items").select("*", head).eq("type", "found").eq("status", "active"),
    supabase.from("items").select("*", head).eq("status", "returned"),
  ]);
  return { lost: lost.count ?? 0, waiting: waiting.count ?? 0, returned: returned.count ?? 0 };
}

export type ExploreFilters = { q?: string; type?: string; category?: string; color?: string; location?: string; page?: number };

export async function searchItems(f: ExploreFilters) {
  const supabase = await createClient();
  const page = Math.max(1, f.page ?? 1);
  let query = supabase.from("items").select("*", { count: "exact" }).in("status", OPEN);

  if (f.type === "lost" || f.type === "found") query = query.eq("type", f.type);
  if (f.category) query = query.eq("category", f.category);
  if (f.color) query = query.eq("color", f.color);
  if (f.location) query = query.eq("location", f.location);
  const q = cleanSearch(f.q ?? "");
  if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);

  const from = (page - 1) * PAGE_SIZE;
  const { data, count } = await query.order("created_at", { ascending: false }).range(from, from + PAGE_SIZE - 1);
  return { items: data ?? [], total: count ?? 0, page, pages: Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE)) };
}

export async function getItem(id: string): Promise<Item | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("items").select("*").eq("id", id).maybeSingle();
  return data;
}

// Reports that could match this one: the other type, still open, within the date window.
// The scoring itself happens in lib/matching.ts.
export async function getMatchCandidates(item: Item): Promise<Item[]> {
  const supabase = await createClient();
  const shift = (days: number) => {
    const d = new Date(`${item.event_date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  };
  const { data } = await supabase.from("items").select("*")
    .eq("type", item.type === "lost" ? "found" : "lost").eq("status", "active")
    .gte("event_date", shift(-MAX_DAYS_APART)).lte("event_date", shift(MAX_DAYS_APART))
    .limit(100);
  return data ?? [];
}

export async function getMyItems(userId: string) {
  const supabase = await createClient();
  const { data: items } = await supabase.from("items").select("*")
    .eq("user_id", userId).order("created_at", { ascending: false });
  // RLS lets a finder read claims on their own items; count the ones waiting for review.
  const { data: pending } = await supabase.from("claims").select("item_id")
    .eq("status", "pending").in("item_id", (items ?? []).map((i) => i.id));
  const waiting = new Map<string, number>();
  for (const c of pending ?? []) waiting.set(c.item_id, (waiting.get(c.item_id) ?? 0) + 1);
  return (items ?? []).map((item: Item) => ({ item, pendingClaims: waiting.get(item.id) ?? 0 }));
}

export async function getSecretQuestion(itemId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_secret_question", { p_item_id: itemId });
  return data;
}

export async function getItemClaims(itemId: string): Promise<ItemClaim[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_item_claims", { p_item_id: itemId });
  return data ?? [];
}

export async function getMyClaims(): Promise<MyClaim[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_my_claims");
  return data ?? [];
}

// The current user's claims on one item: has one pending? how many tries used?
export async function getMyClaimState(itemId: string, userId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("claims").select("status")
    .eq("item_id", itemId).eq("claimant_id", userId);
  const claims = data ?? [];
  return { attempts: claims.length, status: claims.find((c) => c.status !== "rejected")?.status ?? null };
}
