"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/app/actions/auth";

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "กรุณาเข้าสู่ระบบก่อน" };
  const fullName = String(form.get("full_name") ?? "").trim();
  if (fullName.length < 2 || fullName.length > 100) return { error: "ชื่อต้องยาว 2 ถึง 100 ตัวอักษร" };

  const supabase = await createClient();
  // Only the name is sent; the database trigger blocks role/email changes anyway.
  const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", user.id);
  if (error) return { error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" };
  revalidatePath("/", "layout");
  return { message: "บันทึกแล้ว" };
}
