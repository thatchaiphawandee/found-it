"use client";

import { useFormStatus } from "react-dom";

// Disables every submit in the form while the action runs, so a slow network
// can't send an approve or a return twice. The pressed button says it's working.
export function SubmitButton(props: { name?: string; value?: string; className: string; children: React.ReactNode; pendingText: string }) {
  const { pending, data } = useFormStatus();
  const mine = pending && (!props.name || data?.get(props.name) === props.value);
  return (
    <button type="submit" name={props.name} value={props.value} className={props.className} disabled={pending} aria-busy={mine}>
      {mine ? props.pendingText : props.children}
    </button>
  );
}
