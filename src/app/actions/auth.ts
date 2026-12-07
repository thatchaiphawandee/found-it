"use server";

import { siteUrl } from "@/lib/site-url";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; message?: string } | undefined;

// Only allow redirects back into this site, never to another domain.
const safeNext = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
};

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  // Same message for wrong email and wrong password, so nobody can probe which emails exist.
  if (error) return { error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง หรือยังไม่ได้ยืนยันอีเมล" };
  redirect(safeNext(form.get("next")));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const fullName = String(form.get("full_name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (fullName.length < 2 || fullName.length > 100) return { error: "กรุณาใส่ชื่อ-นามสกุล" };
  if (password.length < 8) return { error: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร" };

  const supabase = await createClient();
  // The database trigger re-checks the allowed email domain, so this can't be bypassed.
  const { data: settings } = await supabase.from("app_settings").select("allowed_email_domain").single();
  const domain = settings?.allowed_email_domain;
  if (domain && !email.endsWith(`@${domain}`)) return { error: `กรุณาใช้อีเมลโรงเรียน @${domain}` };

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${siteUrl()}/auth/callback`,
    },
  });
  if (error) return { error: error.message.includes("limited to") ? `กรุณาใช้อีเมลโรงเรียน @${domain}` : "สมัครสมาชิกไม่สำเร็จ กรุณาลองใหม่" };
  if (data.session) redirect("/"); // email confirmation is turned off in Supabase
  return { message: "ส่งอีเมลยืนยันแล้ว กรุณาเปิดอีเมลและกดลิงก์ยืนยัน (เปิดในเบราว์เซอร์เดียวกับที่ใช้สมัคร)" };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
