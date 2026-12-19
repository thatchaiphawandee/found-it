"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp } from "@/app/actions/auth";
import { TagMark } from "@/components/layout/Logo";

export function AuthForm({ mode, next, domain }: { mode: "login" | "register"; next?: string; domain?: string | null }) {
  const isLogin = mode === "login";
  const [state, action, pending] = useActionState(isLogin ? signIn : signUp, undefined);

  return (
    <div className="card relative mx-auto mt-4 w-full max-w-md p-6 pt-10 sm:mt-10 sm:p-8 sm:pt-12">
      <TagMark className="absolute -top-7 left-1/2 size-14 -translate-x-1/2 drop-shadow-[0_8px_14px_rgb(176_48_111/0.35)]" />
      <h1 className="text-center text-3xl font-semibold tracking-tight text-slate-900">{isLogin ? "เข้าสู่ระบบ" : "สร้างบัญชี"}</h1>
      <p className="mt-1 text-center text-sm text-slate-600">
        {isLogin ? "ยินดีต้อนรับกลับ" : domain ? `ใช้อีเมลโรงเรียน @${domain}` : "ใช้อีเมลของโรงเรียน"}
      </p>

      {state?.message ? (
        <p role="status" className="mt-6 rounded-lg bg-sky-50 p-4 text-sm text-sky-900">{state.message}</p>
      ) : (
        <form action={action} className="mt-6 space-y-4">
          {next && <input type="hidden" name="next" value={next} />}
          {!isLogin && (
            <div>
              <label htmlFor="full_name" className="label">ชื่อ-นามสกุล</label>
              <input id="full_name" name="full_name" className="input" required minLength={2} maxLength={100} autoComplete="name" />
            </div>
          )}
          <div>
            <label htmlFor="email" className="label">อีเมล</label>
            <input id="email" name="email" type="email" className="input" required autoComplete="email" />
          </div>
          <div>
            <label htmlFor="password" className="label">รหัสผ่าน</label>
            <input id="password" name="password" type="password" className="input" required
              minLength={isLogin ? undefined : 8} autoComplete={isLogin ? "current-password" : "new-password"} />
          </div>
          {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
          {!isLogin && (
            <p className="text-xs text-slate-500">
              เมื่อสร้างบัญชี ถือว่าคุณยอมรับ<Link href="/terms" className="text-accent hover:underline">ข้อกำหนดการใช้งาน</Link>
              และรับทราบ<Link href="/privacy" className="text-accent hover:underline">นโยบายความเป็นส่วนตัว</Link>
            </p>
          )}
          <button type="submit" className="btn-primary w-full" disabled={pending}>
            {pending ? "กรุณารอสักครู่…" : isLogin ? "เข้าสู่ระบบ" : "สร้างบัญชี"}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-slate-600">
        {isLogin ? "ยังไม่มีบัญชี? " : "มีบัญชีอยู่แล้ว? "}
        <Link href={isLogin ? "/register" : "/login"} className="font-medium text-accent hover:underline">
          {isLogin ? "สมัครสมาชิก" : "เข้าสู่ระบบ"}
        </Link>
      </p>
    </div>
  );
}
