import { describe, expect, test } from "bun:test";
import { sumYear } from "./challengeYear";

describe("yearly totals", () => {
  test("last year's push-ups do not count toward this year's goal", () => {
    const entries = [{ date: "2026-06-01", count: 20000 }];
    expect(sumYear(entries, 2027)).toBe(0);
    expect(sumYear(entries, 2027) >= 18250).toBe(false);
  });
  test("an EOY goal of 60,000 with 30,000 this year needs 30,000 more", () => {
    const entries = [{ date: "2026-12-31", count: 999 }, { date: "2027-03-01", count: 30000 }];
    expect(60000 - sumYear(entries, 2027)).toBe(30000);
  });
});
