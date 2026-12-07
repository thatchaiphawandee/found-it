"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { MAX_IMAGE_BYTES, detectImageType, parseReport } from "@/lib/validation";
import type { FormState } from "@/app/actions/auth";

export async function createReport(_: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง" };

  const parsed = parseReport(form);
  if (!parsed.ok) return { error: parsed.error };
  const r = parsed.data;

  const supabase = await createClient();
  let imagePath: string | null = null;
  let imageUrl: string | null = null;

  const file = form.get("image");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_IMAGE_BYTES) return { error: "รูปภาพต้องมีขนาดไม่เกิน 5 MB" };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const ext = detectImageType(bytes);
    if (!ext) return { error: "อัปโหลดได้เฉพาะไฟล์ JPG, PNG หรือ WebP" };

    // Random name inside the user's own folder; storage RLS only allows that folder.
    imagePath = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("item-images")
      .upload(imagePath, bytes, { contentType: ext === "jpg" ? "image/jpeg" : `image/${ext}` });
    if (error) return { error: "อัปโหลดรูปไม่สำเร็จ กรุณาลองใหม่" };
    imageUrl = supabase.storage.from("item-images").getPublicUrl(imagePath).data.publicUrl;
  }

  const { data: id, error } = await supabase.rpc("create_report", {
    p_type: r.type, p_title: r.title, p_description: r.description, p_category: r.category,
    p_color: r.color, p_location: r.location, p_event_date: r.eventDate, p_image_url: imageUrl,
    p_secret_question: r.secretQuestion, p_secret_answer: r.secretAnswer, p_custody: r.custody,
  });

  if (error || !id) {
    if (imagePath) await supabase.storage.from("item-images").remove([imagePath]); // don't leave orphans
    console.error("create_report failed", error?.message);
    return { error: "บันทึกรายงานไม่สำเร็จ ตรวจสอบข้อมูลแล้วลองใหม่" };
  }
  redirect(`/items/${id}`);
}
