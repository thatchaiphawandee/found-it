import { test } from "node:test";
import assert from "node:assert/strict";
import { findMatches, matchLevel, scoreMatch, type Matchable } from "./matching.ts";

const lost: Matchable = { id: "L1", user_id: "u1", type: "lost", status: "active", category: "Bottle", color: "Blue", location: "Library", event_date: "2026-12-05" };
const found = (over: Partial<Matchable>): Matchable =>
  ({ id: "F1", user_id: "u2", type: "found", status: "active", category: "Bottle", color: "Blue", location: "Library", event_date: "2026-12-05", ...over });

test("scores follow the table", () => {
  assert.equal(scoreMatch(lost, found({})).score, 100);
  assert.equal(scoreMatch(lost, found({ color: "Red" })).score, 75);
  assert.equal(scoreMatch(lost, found({ event_date: "2026-12-03" })).score, 95); // 2 days → +10
  assert.equal(scoreMatch(lost, found({ event_date: "2026-12-11" })).score, 90); // 6 days → +5
  assert.equal(scoreMatch(lost, found({ event_date: "2026-12-20" })).score, 85); // 15 days → +0
  assert.equal(scoreMatch(lost, found({ category: "Wallet", color: "Red", location: "Gym", event_date: "2026-12-20" })).score, 0);
});

test("levels", () => {
  assert.equal(matchLevel(100), "strong");
  assert.equal(matchLevel(80), "strong");
  assert.equal(matchLevel(79), "possible");
  assert.equal(matchLevel(50), "possible");
  assert.equal(matchLevel(49), "low");
});

test("bad or missing data does not crash and earns nothing", () => {
  const r = scoreMatch(lost, found({ category: "", color: "  blue ", event_date: "not-a-date" }));
  assert.equal(r.score, 45); // color matches case-insensitively, location matches, no date points
});

test("filters and sorts", () => {
  const candidates = [
    found({ id: "weak", category: "Wallet", color: "Red", location: "Gym" }),        // 15
    found({ id: "best" }),                                                             // 100
    found({ id: "mid", color: "Red" }),                                                // 75
    found({ id: "mine", user_id: "u1" }),                                              // own report → skip
    found({ id: "L1" }),                                                               // same id → skip
    found({ id: "lostToo", type: "lost" }),                                            // same type → skip
    found({ id: "closed", status: "closed" }),                                         // not active → skip
    found({ id: "old", event_date: "2026-09-01" }),                                    // > 30 days → skip
  ];
  const result = findMatches(lost, candidates);
  assert.deepEqual(result.map((m) => m.item.id), ["best", "mid", "weak"]);
  assert.equal(result[2].level, "low"); // low matches are still shown so people can check them
});
