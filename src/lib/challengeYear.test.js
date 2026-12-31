import { describe, expect, test } from "bun:test";
import { challengeYear, challengeToday, challengeDaysRemaining, goalForYear, sumYear } from "./challengeYear";

describe("yearly totals", () => {
  test("January 1 starts at midnight Berlin, not midnight UTC", () => {
    expect(challengeYear(new Date("2026-12-31T22:59:59Z"))).toBe(2026);
    expect(challengeYear(new Date("2026-12-31T23:00:00Z"))).toBe(2027);
    expect(challengeDaysRemaining(new Date("2026-12-31T23:05:00Z"))).toBe(365);
    expect(challengeDaysRemaining(new Date("2027-12-31T12:00:00Z"))).toBe(1);
  });
  test("last year's push-ups do not count toward this year's goal", () => {
    const entries = [{ date: "2026-06-01", count: 20000 }];
    expect(sumYear(entries, 2027)).toBe(0);
    expect(sumYear(entries, 2027) >= 18250).toBe(false);
  });
  test("an EOY goal of 60,000 with 30,000 this year needs 30,000 more", () => {
    const entries = [{ date: "2026-12-31", count: 999 }, { date: "2027-03-01", count: 30000 }];
    expect(60000 - sumYear(entries, 2027)).toBe(30000);
  });
  test("group calendar dates start January 1 while UTC is still December 31", () => {
    const date = challengeToday(new Date("2026-12-31T23:00:00Z"));
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2027, 0, 1]);
  });
  test("year rankings exclude both previous and future years", () => {
    expect(sumYear([{ date: "2026-12-31", count: 999 }, { date: "2027-01-01", count: 10 }, { date: "2028-01-01", count: 999 }], 2027)).toBe(10);
  });
  test("last year's goal stays stored but is not shown as this year's target", () => {
    expect(goalForYear(40012, 2026, 2027)).toBe(0);
    expect(goalForYear(30000, null, 2027)).toBe(0);
    expect(goalForYear(29930, 2027, 2027)).toBe(29930);
  });
});
