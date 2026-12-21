import { describe, expect, test } from "bun:test";
import { groupPastChallenges, visiblePastChallenges } from "./pastChallenges";

const challenge = (id, year, goal, completedAt) => ({
  id,
  challenge_year: year,
  goal,
  completed_at: completedAt,
  total_at_completion: goal,
  period_start: `${year}-01-01`,
  period_end: completedAt,
  average_pushups: 100,
  best_day_count: 200,
  best_day_date: completedAt,
  average_day_of_week: 1,
  days_logged: 100,
  best_streak: 10,
});

describe("groupPastChallenges", () => {
  test("puts two reached goals under one 2025 heading", () => {
    const groups = groupPastChallenges([
      challenge("30k", 2025, 30000, "2025-08-01"),
      challenge("40k", 2025, 40000, "2025-11-01"),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.year).toBe(2025);
    expect(groups[0]?.challenges.map((item) => item.goal)).toEqual([40000, 30000]);
  });

  test("creates a separate newest-first section for 2026", () => {
    const groups = groupPastChallenges([
      challenge("2025", 2025, 30000, "2025-08-01"),
      challenge("2026", 2026, 30000, "2026-07-01"),
    ]);
    expect(groups.map((group) => group.year)).toEqual([2026, 2025]);
  });
});
describe("year-end results", () => {
  test("an unfinished year still gets its own section", () => {
    const groups = groupPastChallenges([], [{ id: "y", challenge_year: 2026, goal: 30000, final_total: 28500, goal_reached: false, average_pushups: 100, best_day_count: 300, best_day_date: null, days_logged: 285, best_streak: 20 }]);
    expect(groups.map((g) => g.year)).toEqual([2026]);
    expect(groups[0].yearEnd.goal_reached).toBe(false);
  });
});

describe("display-only milestone exclusion", () => {
  test("hides only Michi's accidental milestone without mutating saved history", () => {
    const accidental = Object.freeze(challenge("03eeb653-42d0-478d-8d98-285fa03b8d3f", 2026, 1722, "2026-01-16"));
    const real = Object.freeze(challenge("be8a2230-d1b9-44a2-923d-bb247384b651", 2026, 30000, "2026-09-17"));
    const sameGoalElsewhere = Object.freeze(challenge("other-user-milestone", 2026, 1722, "2026-01-16"));
    const saved = Object.freeze([accidental, real, sameGoalElsewhere]);
    expect(visiblePastChallenges(saved)).toEqual([real, sameGoalElsewhere]);
    expect(saved).toEqual([accidental, real, sameGoalElsewhere]);
    expect(groupPastChallenges(visiblePastChallenges(saved))[0].challenges).toEqual([real, sameGoalElsewhere]);
  });
});
