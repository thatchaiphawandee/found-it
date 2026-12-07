"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { userMessage } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

// Each action checks the admin role here AND the database checks is_admin() in RLS.
// Errors come back as ?error= on the admin page so the admin sees what failed.

const back = (tab: string, error?: string) =>
  redirect(`/admin?tab=${tab}${error ? `&error=${encodeURIComponent(error)}` : ""}`);
const id = (form: FormData, key = "id") => {
  const v = String(form.get(key) ?? "");
  return isUuid(v) ? v : null;
};

export async function setItemStatus(form: FormData) {
  await requireAdmin();
  const itemId = id(form);
  const status = String(form.get("status"));
  if (!itemId || !["active", "closed"].includes(status)) back("items", "ข้อมูลไม่ถูกต้อง");
  const supabase = await createClient();
  const { error } = await supabase.from("items").update({ status }).eq("id", itemId!);
  if (error) back("items", "เปลี่ยนสถานะไม่สำเร็จ");
  revalidatePath("/", "layout");
  back("items");
}

export async function deleteItem(form: FormData) {
  await requireAdmin();
  const itemId = id(form);
  if (!itemId) back("items", "ข้อมูลไม่ถูกต้อง");
  const supabase = await createClient();
  const { data: item } = await supabase.from("items").select("image_url").eq("id", itemId!).single();
  // Claims, secrets go with the item (on delete cascade).
  const { error } = await supabase.from("items").delete().eq("id", itemId!);
  if (error) back("items", "ลบไม่สำเร็จ");
  const path = item?.image_url?.split("/item-images/")[1];
  if (path) await supabase.storage.from("item-images").remove([decodeURIComponent(path)]);
  revalidatePath("/", "layout");
  back("items");
}

// Dispute help: clears someone's wrong answers on one item so they can try again.
export async function resetAttempts(form: FormData) {
  await requireAdmin();
  const claimantId = id(form, "claimant_id");
  const itemId = id(form, "item_id");
  if (!claimantId || !itemId) back("overview", "ข้อมูลไม่ถูกต้อง");
  const supabase = await createClient();
  const { error } = await supabase.from("claims").delete()
    .eq("claimant_id", claimantId!).eq("item_id", itemId!).eq("status", "rejected").eq("verified", false);
  if (error) back("overview", "รีเซ็ตไม่สำเร็จ");
  back("overview");
}

export async function setRole(form: FormData) {
  const admin = await requireAdmin();
  const userId = id(form);
  const role = String(form.get("role"));
  if (!userId || !["student", "admin"].includes(role)) back("users", "ข้อมูลไม่ถูกต้อง");
  if (userId === admin.id) back("users", "เปลี่ยนบทบาทของตัวเองไม่ได้ เพื่อกันระบบไม่เหลือผู้ดูแล");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId!);
  if (error) back("users", "เปลี่ยนบทบาทไม่สำเร็จ");
  back("users");
}

export async function setDomain(form: FormData) {
  await requireAdmin();
  const raw = String(form.get("domain") ?? "").trim().toLowerCase().replace(/^@/, "");
  if (raw && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(raw)) back("settings", "รูปแบบโดเมนไม่ถูกต้อง เช่น school.ac.th");
  const supabase = await createClient();
  const { error } = await supabase.from("app_settings").update({ allowed_email_domain: raw || null }).eq("id", true);
  if (error) back("settings", "บันทึกไม่สำเร็จ");
  back("settings");
}

// ── Discipline office desk ──────────────────────────────────────────────
// The database functions check is_admin() again and enforce the order:
// receive → review → hand back. A failure comes back as ?error= on the office tab.

async function officeRpc(rpc: "receive_item" | "review_claim" | "confirm_return", args: Record<string, unknown>) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc(rpc, args);
  if (error) back("office", userMessage(error));
  revalidatePath("/", "layout");
  back("office");
}

export async function receiveItem(form: FormData) {
  const itemId = id(form);
  if (!itemId) back("office", "ข้อมูลไม่ถูกต้อง");
  await officeRpc("receive_item", { p_item_id: itemId });
}

export async function officeReview(form: FormData) {
  const claimId = id(form);
  if (!claimId) back("office", "ข้อมูลไม่ถูกต้อง");
  await officeRpc("review_claim", { p_claim_id: claimId, p_approve: form.get("decision") === "approve" });
}

export async function officeReturn(form: FormData) {
  const claimId = id(form);
  if (!claimId) back("office", "ข้อมูลไม่ถูกต้อง");
  await officeRpc("confirm_return", { p_claim_id: claimId });
}
