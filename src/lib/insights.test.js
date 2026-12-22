import { describe, expect, test } from "bun:test";
import { challengeDays, computeInsights, defaultOpenChallengeId, goalPercent } from "./insights";

const e = (user_id, date, count) => ({ user_id, date, count });

describe("challenge goal card", () => {
  test("Jan 1 – Sep 17, 2026 is 260 days", () => {
    expect(challengeDays("2026-01-01", "2026-09-17")).toBe(260);
  });

  test("pill shows 100% for 30,002 of 30,000 and the real value above 100", () => {
    expect(goalPercent(30002, 30000)).toBe(100);
    expect(goalPercent(1792, 1722)).toBe(104);
  });

  test("only the newest challenge starts expanded", () => {
    const years = [
      { challenges: [] },
      { challenges: [{ id: "60k" }, { id: "47k" }, { id: "30k" }] },
    ];
    expect(defaultOpenChallengeId(years)).toBe("60k");
    expect(defaultOpenChallengeId([])).toBeNull();
  });
});

describe("computeInsights with a challenge period", () => {
  const entries = [
    e("me", "2026-01-01", 100),
    e("me", "2026-01-02", 50),
    e("me", "2026-01-04", 70),
    e("me", "2026-01-05", 80),
    e("me", "2026-01-06", 90),
    e("me", "2026-01-20", 900), // after the period
    e("rival", "2026-01-01", 60),
    e("rival", "2026-01-02", 55),
    e("rival", "2026-01-20", 10),
  ];
  const range = { start: "2026-01-01", end: "2026-01-06" };

  test("ignores push-ups outside the period", () => {
    const inPeriod = computeInsights(entries, "me", range);
    expect(inPeriod.bestDay).toEqual({ count: 100, date: "2026-01-01" });
    expect(inPeriod.total).toBe(390);
    const full = computeInsights(entries, "me");
    expect(full.bestDay.count).toBe(900);
  });

  test("a week only partly inside the period counts just its days inside", () => {
    // Jan 7 (500) is outside: the week of Jan 5 stays at 170, so Dec 29's week (220) wins.
    const r = computeInsights(
      [...entries, e("me", "2026-01-07", 500)],
      "me",
      range,
    );
    expect(r.bestWeek).toEqual({ count: 220, key: "2025-12-29" });
    expect(r.bestMonth).toEqual({ count: 390, key: "2026-01" });
  });

  test("consistency: average per day of the period, days logged, best streak", () => {
    const r = computeInsights(entries, "me", range);
    expect(r.daysLogged).toBe(5);
    expect(r.bestStreak).toBe(3); // Jan 4–6
    expect(r.avgPerDay).toBe(65); // 390 / 6 days
  });

  test("group wins are counted inside the period only", () => {
    const r = computeInsights(entries, "me", range);
    expect(r.dailyWinKeys.sort()).toEqual(["2026-01-01", "2026-01-04", "2026-01-05", "2026-01-06"]);
    expect(r.monthlyWins).toBe(1);
    expect(computeInsights(entries, "rival", range).dailyWinKeys).toEqual(["2026-01-02"]);
  });

  test("weekday averages use period days only", () => {
    const r = computeInsights(entries, "me", range);
    expect(r.weekdayAvg[1]).toBe(90); // Tuesday Jan 6; Jan 20 (Tue, 900) excluded
  });
});
