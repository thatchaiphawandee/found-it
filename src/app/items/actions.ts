"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { userMessage } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { isUuid, parseReport } from "@/lib/validation";
import type { FormState } from "@/app/actions/auth";

// Every action re-checks the session, and the database functions check again who is
// allowed to do what. The page hiding a button is never the only protection.

const idFrom = (form: FormData, key = "id") => {
  const id = String(form.get(key) ?? "");
  return isUuid(id) ? id : null;
};

export async function submitClaim(_: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  const itemId = idFrom(form, "item_id");
  if (!user) return { error: "กรุณาเข้าสู่ระบบก่อน" };
  if (!itemId) return { error: "ไม่พบของชิ้นนี้" };

  const answer = String(form.get("answer") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  if (!answer) return { error: "ใส่คำตอบของคำถามยืนยัน" };
  if (answer.length > 100 || message.length > 500) return { error: "ข้อความยาวเกินไป" };

  const supabase = await createClient();
  const { data: verified, error } = await supabase.rpc("submit_claim", { p_item_id: itemId, p_answer: answer, p_message: message });
  if (error) return { error: userMessage(error) };

  revalidatePath(`/items/${itemId}`);
  if (verified) return { message: "ส่งคำขอแล้ว รอการตรวจสอบ ติดตามสถานะได้ที่หน้าคำขอของฉัน" };
  // Office items: a non-matching answer still goes to the teacher, who checks in person.
  const { data: item } = await supabase.from("items").select("custody").eq("id", itemId).single();
  return item && item.custody !== "finder"
    ? { message: "ส่งคำขอแล้ว คำตอบไม่ตรงกับที่ผู้พบตั้งไว้ ครูห้องปกครองจะตรวจสอบเพิ่ม ติดตามสถานะได้ที่หน้าคำขอของฉัน" }
    : { error: "คำตอบไม่ถูกต้อง" };
}

async function claimAction(rpc: "review_claim" | "confirm_return", args: Record<string, unknown>, itemId: string | null) {
  const supabase = await createClient();
  const { error } = await supabase.rpc(rpc, args);
  if (error) redirect(`/items/${itemId}?error=${encodeURIComponent(userMessage(error))}`);
  revalidatePath(`/items/${itemId}`);
}

export async function reviewClaim(form: FormData) {
  const claimId = idFrom(form);
  if (!claimId || !(await getCurrentUser())) return;
  await claimAction("review_claim", { p_claim_id: claimId, p_approve: form.get("decision") === "approve" }, idFrom(form, "item_id"));
}

export async function confirmReturn(form: FormData) {
  const claimId = idFrom(form);
  if (!claimId || !(await getCurrentUser())) return;
  await claimAction("confirm_return", { p_claim_id: claimId }, idFrom(form, "item_id"));
}

export async function closeItem(form: FormData) {
  const id = idFrom(form);
  if (!id || !(await getCurrentUser())) return;
  const supabase = await createClient();
  // RLS only lets the owner close their own active report.
  await supabase.from("items").update({ status: "closed" }).eq("id", id);
  revalidatePath("/my-items");
}

export async function updateReport(_: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  const id = idFrom(form);
  if (!user) return { error: "กรุณาเข้าสู่ระบบก่อน" };
  if (!id) return { error: "ไม่พบรายงานนี้" };

  const parsed = parseReport(form, new Date(), true);
  if (!parsed.ok) return { error: parsed.error };
  const r = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.from("items")
    .update({ title: r.title, description: r.description, category: r.category, color: r.color, location: r.location, event_date: r.eventDate })
    .eq("id", id).select("id");
  if (error) return { error: userMessage(error) };
  if (!data?.length) return { error: "แก้ไขได้เฉพาะรายงานของคุณที่ยังเปิดอยู่" }; // RLS matched no row
  redirect(`/items/${id}`);
}
