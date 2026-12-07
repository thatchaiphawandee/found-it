import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ClaimStatus, Item, OfficeClaim, Profile } from "@/types/database";

// Admin reads. These are ordinary queries: RLS returns every row only because
// is_admin() is true for the caller. A student running the same code gets their own rows.

export type AdminClaim = {
  id: string;
  status: ClaimStatus;
  verified: boolean;
  created_at: string;
  item_id: string;
  claimant_id: string;
  item: { title: string } | null;
  claimant: { full_name: string; email: string } | null;
};

const CLAIM_COLUMNS = "id, status, verified, created_at, item_id, claimant_id, item:items(title), claimant:profiles!claims_claimant_id_fkey(full_name, email)";

export async function getAdminStats() {
  const supabase = await createClient();
  const head = { count: "exact", head: true } as const;
  const [users, lost, found, returned, pending] = await Promise.all([
    supabase.from("profiles").select("*", head),
    supabase.from("items").select("*", head).eq("type", "lost"),
    supabase.from("items").select("*", head).eq("type", "found"),
    supabase.from("items").select("*", head).eq("status", "returned"),
    supabase.from("claims").select("*", head).eq("status", "pending"),
  ]);
  return {
    users: users.count ?? 0, lost: lost.count ?? 0, found: found.count ?? 0,
    returned: returned.count ?? 0, pendingClaims: pending.count ?? 0,
  };
}

export async function getAdminItems(status?: string): Promise<Item[]> {
  const supabase = await createClient();
  let q = supabase.from("items").select("*").order("created_at", { ascending: false }).limit(100);
  if (status) q = q.eq("status", status);
  return (await q).data ?? [];
}

export async function getAdminClaims(limit = 100): Promise<AdminClaim[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("claims").select(CLAIM_COLUMNS)
    .order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as unknown as AdminClaim[];
}

// "Suspicious" = someone answered wrong 2+ times on the same item: either a guesser,
// or a real owner who forgot, which is when an admin may reset their attempts.
export async function getSuspicious() {
  const supabase = await createClient();
  const { data } = await supabase.from("claims").select(CLAIM_COLUMNS)
    .eq("verified", false).order("created_at", { ascending: false }).limit(500);
  const groups = new Map<string, { claim: AdminClaim; wrong: number }>();
  for (const c of (data ?? []) as unknown as AdminClaim[]) {
    const key = `${c.claimant_id}:${c.item_id}`;
    const g = groups.get(key);
    if (g) g.wrong++; else groups.set(key, { claim: c, wrong: 1 });
  }
  return [...groups.values()].filter((g) => g.wrong >= 2).sort((a, b) => b.wrong - a.wrong);
}

export async function getAdminUsers(): Promise<Profile[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(200);
  return data ?? [];
}

export async function getAllowedDomain(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("app_settings").select("allowed_email_domain").single();
  return data?.allowed_email_domain ?? null;
}

// Discipline-office desk: items students say they brought, and claims on office items.
export async function getOfficeDesk() {
  const supabase = await createClient();
  const [incoming, queue, held] = await Promise.all([
    supabase.from("items").select("*").eq("custody", "office_pending").eq("status", "active").order("created_at"),
    supabase.rpc("get_office_queue"),
    supabase.from("items").select("*", { count: "exact", head: true }).eq("custody", "office").in("status", ["active", "pending"]),
  ]);
  const claims = (queue.data ?? []) as OfficeClaim[];
  return {
    incoming: (incoming.data ?? []) as Item[],
    toReview: claims.filter((c) => c.claim_status === "pending"),
    toHandBack: claims.filter((c) => c.claim_status === "approved"),
    heldCount: held.count ?? 0,
  };
}
