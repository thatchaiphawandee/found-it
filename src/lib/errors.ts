import type { PostgrestError } from "@supabase/supabase-js";

// Our SQL functions raise user-facing Thai messages with SQLSTATE P0001.
// Anything else (constraint names, permission details) stays in the server log.
export function userMessage(error: PostgrestError, fallback = "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง"): string {
  if (error.code === "P0001") return error.message;
  console.error(error.code, error.message);
  return fallback;
}
