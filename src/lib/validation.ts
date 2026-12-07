// Server-side input checks. The browser form also validates, but anyone can skip
// the browser, so these run again in every server action. The database has its
// own CHECK constraints as the last line of defence.
import { CATEGORIES, COLORS, LOCATIONS } from "./constants.ts";

export type ReportInput = {
  type: "lost" | "found";
  title: string;
  description: string;
  category: string;
  color: string;
  location: string;
  eventDate: string;
  secretQuestion: string | null;
  secretAnswer: string | null;
  custody: "office_pending"; // found items always go to the discipline office; ignored for lost
};

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const oneOf = (list: readonly string[], v: string) => list.includes(v);

// editing: the secret question is set once at creation and is not part of the edit form.
export function parseReport(form: FormData, today = new Date(), editing = false): Result<ReportInput> {
  const type = text(form, "type");
  const title = text(form, "title");
  const description = text(form, "description");
  const category = text(form, "category");
  const color = text(form, "color");
  const location = text(form, "location");
  const eventDate = text(form, "event_date");

  if (type !== "lost" && type !== "found") return { ok: false, error: "เลือกว่าของหายหรือพบของ" };
  if (title.length < 3 || title.length > 100) return { ok: false, error: "ชื่อของต้องยาว 3 ถึง 100 ตัวอักษร" };
  if (description.length > 1000) return { ok: false, error: "รายละเอียดต้องไม่เกิน 1000 ตัวอักษร" };
  if (!oneOf(CATEGORIES, category)) return { ok: false, error: "เลือกประเภทของ" };
  if (!oneOf(COLORS, color)) return { ok: false, error: "เลือกสี" };
  if (!oneOf(LOCATIONS, location)) return { ok: false, error: "เลือกสถานที่" };

  const date = new Date(`${eventDate}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || Number.isNaN(date.getTime()))
    return { ok: false, error: "ใส่วันที่ให้ถูกต้อง" };
  // One day of slack for time zones; the database checks the same rule.
  if (date.getTime() > today.getTime() + 86_400_000) return { ok: false, error: "วันที่ต้องไม่เป็นวันในอนาคต" };

  let secretQuestion: string | null = null;
  let secretAnswer: string | null = null;
  if (type === "found" && !editing) {
    secretQuestion = text(form, "secret_question");
    secretAnswer = text(form, "secret_answer");
    if (secretQuestion.length < 5 || secretQuestion.length > 200)
      return { ok: false, error: "ตั้งคำถามยืนยัน (5 ถึง 200 ตัวอักษร)" };
    if (secretAnswer.length < 1 || secretAnswer.length > 100)
      return { ok: false, error: "ใส่คำตอบของคำถามยืนยัน" };
  }

  // Every found item goes through the discipline office (the database enforces it too).
  const custody = "office_pending" as const;

  return { ok: true, data: { type, title, description, category, color, location, eventDate, secretQuestion, secretAnswer, custody } };
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// The browser-reported MIME type can be faked, so look at the file's first bytes.
export function detectImageType(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  const at = (i: number, ...b: number[]) => b.every((v, j) => bytes[i + j] === v);
  if (at(0, 0xff, 0xd8, 0xff)) return "jpg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "webp";
  return null;
}

// PostgREST filter strings treat , ( ) as syntax and % * as wildcards; strip them from search text.
export function cleanSearch(q: string): string {
  return q.replace(/[,()%*\\]/g, " ").trim().slice(0, 60);
}

export function isUuid(v: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}
