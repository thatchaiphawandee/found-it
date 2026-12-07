// Run with: npm test   (Node's built-in test runner, no extra library)
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseReport, detectImageType, cleanSearch, isUuid } from "./validation.ts";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
const base = { type: "lost", title: "Black wallet", category: "Wallet", color: "Black", location: "Canteen", event_date: "2026-12-01" };
const today = new Date("2026-12-05T00:00:00Z");

test("accepts a valid lost report", () => {
  const r = parseReport(form(base), today);
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.data.secretQuestion, null);
});

test("rejects bad fields", () => {
  assert.equal(parseReport(form({ ...base, type: "stolen" }), today).ok, false);
  assert.equal(parseReport(form({ ...base, title: "ab" }), today).ok, false);
  assert.equal(parseReport(form({ ...base, category: "Spaceship" }), today).ok, false);
  assert.equal(parseReport(form({ ...base, event_date: "2027-01-01" }), today).ok, false);
  assert.equal(parseReport(form({ ...base, event_date: "yesterday" }), today).ok, false);
});

test("found reports need a verification question and answer", () => {
  assert.equal(parseReport(form({ ...base, type: "found" }), today).ok, false);
  const r = parseReport(form({ ...base, type: "found", secret_question: "What is inside?", secret_answer: "A bus card" }), today);
  assert.equal(r.ok, true);
  assert.equal(parseReport(form({ ...base, type: "found" }), today, true).ok, true); // editing skips the secret
  assert.equal(r.ok && r.data.custody, "office_pending"); // found items default to the office
  const kept = parseReport(form({ ...base, type: "found", secret_question: "What is inside?", secret_answer: "A bus card", custody: "finder" }), today);
  assert.equal(kept.ok && kept.data.custody, "office_pending"); // keeping it yourself is no longer an option
});

test("detects images by their bytes, not their name", () => {
  assert.equal(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "jpg");
  assert.equal(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "png");
  assert.equal(detectImageType(new TextEncoder().encode("RIFF....WEBPVP8 ")), "webp");
  assert.equal(detectImageType(new TextEncoder().encode("<script>alert(1)</script>")), null);
});

test("search text cannot inject filter syntax", () => {
  assert.equal(cleanSearch("bottle,status.eq.closed"), "bottle status.eq.closed");
  assert.equal(cleanSearch("  (100%) "), "100");
  assert.equal(isUuid("aaaaaaaa-0000-0000-0000-000000000001"), true);
  assert.equal(isUuid("1 or 1=1"), false);
});
