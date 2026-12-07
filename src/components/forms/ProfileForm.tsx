"use client";

import { useActionState } from "react";
import { updateProfile } from "@/app/profile/actions";

export function ProfileForm({ fullName }: { fullName: string }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="full_name" className="label">ชื่อ-นามสกุล</label>
        <input id="full_name" name="full_name" defaultValue={fullName} className="input" required minLength={2} maxLength={100} autoComplete="name" />
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state?.message && <p role="status" className="text-sm text-emerald-700">{state.message}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</button>
    </form>
  );
}
