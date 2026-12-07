import type { Metadata } from "next";
import { AuthForm } from "@/components/forms/AuthForm";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "สมัครสมาชิก" };

export default async function RegisterPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("app_settings").select("allowed_email_domain").single();
  return (
    <div className="py-8">
      <AuthForm mode="register" domain={data?.allowed_email_domain} />
    </div>
  );
}
