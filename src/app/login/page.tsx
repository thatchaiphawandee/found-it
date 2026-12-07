import type { Metadata } from "next";
import { AuthForm } from "@/components/forms/AuthForm";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  return (
    <div className="space-y-4 py-8">
      {error === "confirm" && (
        <p role="alert" className="mx-auto max-w-md rounded-lg bg-red-50 p-4 text-sm text-red-800">
          ลิงก์ยืนยันไม่ถูกต้องหรือหมดอายุ ลองเข้าสู่ระบบ หรือสมัครใหม่เพื่อรับลิงก์ใหม่
        </p>
      )}
      <AuthForm mode="login" next={typeof next === "string" ? next : undefined} />
    </div>
  );
}
