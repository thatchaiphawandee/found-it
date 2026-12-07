// Rule-based matching between lost and found reports.
// Pure functions only: no database, no React. That keeps the rules easy to test
// and easy to explain, and the item page just calls findMatches().
//
// A score is a suggestion, never proof of ownership. Claims are still decided
// by the secret question and the finder's review.

export type Matchable = {
  id: string;
  user_id: string;
  type: "lost" | "found";
  status: string;
  category: string;
  color: string;
  location: string;
  event_date: string; // YYYY-MM-DD
};

export type MatchLevel = "strong" | "possible" | "low";
export type Match<T> = { item: T; score: number; level: MatchLevel; reasons: string[] };

const DAY = 86_400_000;
export const MAX_DAYS_APART = 30; // beyond this we don't even compare

const same = (a: string, b: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

function daysApart(a: string, b: string): number | null {
  const ta = Date.parse(`${a}T00:00:00Z`);
  const tb = Date.parse(`${b}T00:00:00Z`);
  if (Number.isNaN(ta) || Number.isNaN(tb)) return null; // bad date → no date points, not a crash
  return Math.round(Math.abs(ta - tb) / DAY);
}

export function scoreMatch(a: Matchable, b: Matchable): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  if (same(a.category, b.category)) { score += 40; reasons.push("category"); }
  if (same(a.color, b.color)) { score += 25; reasons.push("color"); }
  if (same(a.location, b.location)) { score += 20; reasons.push("location"); }

  const days = daysApart(a.event_date, b.event_date);
  if (days !== null) {
    const datePoints = days <= 1 ? 15 : days <= 3 ? 10 : days <= 7 ? 5 : 0;
    if (datePoints) { score += datePoints; reasons.push("date"); }
  }
  return { score, reasons }; // max 40 + 25 + 20 + 15 = 100
}

export function matchLevel(score: number): MatchLevel {
  return score >= 80 ? "strong" : score >= 50 ? "possible" : "low";
}

// Only lost ↔ found, only active, never the same report, never the reporter's own reports,
// and only within MAX_DAYS_APART. Highest score first; ties go to the closer date.
export function findMatches<T extends Matchable>(target: Matchable, candidates: T[], limit = 6): Match<T>[] {
  return candidates
    .filter((c) =>
      c.id !== target.id &&
      c.user_id !== target.user_id &&
      c.type !== target.type &&
      c.status === "active" &&
      (daysApart(c.event_date, target.event_date) ?? Infinity) <= MAX_DAYS_APART)
    .map((item) => {
      const { score, reasons } = scoreMatch(target, item);
      return { item, score, level: matchLevel(score), reasons };
    })
    .sort((x, y) => y.score - x.score ||
      (daysApart(x.item.event_date, target.event_date) ?? 0) - (daysApart(y.item.event_date, target.event_date) ?? 0))
    .slice(0, limit);
}
