"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp } from "@/app/actions/auth";

export function AuthForm({ mode, next, domain }: { mode: "login" | "register"; next?: string; domain?: string | null }) {
  const isLogin = mode === "login";
  const [state, action, pending] = useActionState(isLogin ? signIn : signUp, undefined);

  return (
    <div className="mx-auto grid w-full max-w-4xl overflow-hidden rounded-lg border border-slate-200 md:grid-cols-2">
      <p className="hidden flex-col text-5xl font-semibold leading-tight tracking-tight text-white md:flex" aria-hidden>
        <span className="flex flex-1 items-end bg-school-pink p-8 pb-4">ของหาย?</span>
        <span className="flex-1 bg-school-blue p-8 pt-4">เราช่วย<br />พากลับได้</span>
      </p>
      <div className="bg-surface p-6 sm:p-10">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{isLogin ? "เข้าสู่ระบบ" : "สร้างบัญชี"}</h1>
      <p className="mt-1 text-slate-600">
        {isLogin ? "ใช้อีเมลที่สมัครไว้" : domain ? `ใช้อีเมลโรงเรียน @${domain}` : "ใช้อีเมลของโรงเรียน"}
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
          <button type="submit" className="btn-primary h-12 w-full text-base" disabled={pending}>
            {pending ? "กรุณารอสักครู่…" : isLogin ? "เข้าสู่ระบบ" : "สร้างบัญชี"}
          </button>
        </form>
      )}

      <p className="mt-6 text-sm text-slate-600">
        {isLogin ? "ยังไม่มีบัญชี? " : "มีบัญชีอยู่แล้ว? "}
        <Link href={isLogin ? "/register" : "/login"} className="font-medium text-accent hover:underline">
          {isLogin ? "สมัครสมาชิก" : "เข้าสู่ระบบ"}
        </Link>
      </p>
      </div>
    </div>
  );
}
