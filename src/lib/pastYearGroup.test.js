import { expect, test } from "bun:test";
import { summarizePastYearGroup } from "./pastYearGroup";

const row = (user_id, total_pushups, final_rank) => ({ user_id, total_pushups, final_rank, display_name: user_id });

test("group effort includes every participant and averages over the full year, including rest days", () => {
  expect(summarizePastYearGroup([row("a", 30000, 1), row("b", 6500, 2)], 2026))
    .toEqual({ total: 36500, days: 365, average: 100 });
});

test("a leap-year group average uses 366 calendar days", () => {
  expect(summarizePastYearGroup([row("a", 36600, 1)], 2024))
    .toEqual({ total: 36600, days: 366, average: 100 });
});

test("empty archived group has zero effort", () => {
  expect(summarizePastYearGroup([], 2026)).toEqual({ total: 0, days: 365, average: 0 });
});