import { describe, expect, test } from "bun:test";
import { adjustEntry, buildSampleData, toPU, sumRange, DEFAULT_MINUTE_FACTOR, projectGoalDate, kbStep, kbTargets } from "./demoDisciplines";

describe("demo disciplines (kettlebell minutes)", () => {
  test("1 kettlebell minute = 10 PU: 120 push-ups + 18 min = 300 PU", () => {
    expect(toPU(120, 18, DEFAULT_MINUTE_FACTOR)).toBe(300);
  });
  test("circuit tap = 6 min; sets tap = 3/4/5 min by level", () => {
    expect(kbStep("expert", "circuit")).toBe(6);
    expect(kbStep("beginner", "sets")).toBe(3);
    expect(kbStep("athlete", "sets")).toBe(4);
    expect(kbStep("expert", "sets")).toBe(5);
  });
  test("minus removes the same step and never goes below 0", () => {
    expect(adjustEntry("kettlebell", 6, 1, 6)).toBe(12);
    expect(adjustEntry("kettlebell", 2, -1, 4)).toBe(0);
  });
  test("targets: daily = level minutes, weekly × workouts, yearly × 50", () => {
    expect(kbTargets("beginner", 2)).toEqual({ daily: 18, weekly: 36, yearly: 1800 });
    expect(kbTargets("expert", 3)).toEqual({ daily: 30, weekly: 90, yearly: 4500 });
  });
  test("push-ups move by 10 and cap at 1,000", () => {
    expect(adjustEntry("pushups", 995, 1)).toBe(1000);
    expect(adjustEntry("pushups", 7, -1)).toBe(0);
  });
  test("sample data: full workouts in minutes, no future days", () => {
    const today = new Date(2026, 11, 13); // Sunday
    const { pushups, kettlebell } = buildSampleData(today, "athlete", 3);
    expect(Object.keys(pushups).every((k) => k <= "2026-12-13")).toBe(true);
    expect(Object.values(kettlebell).every((v) => v === 24)).toBe(true);
    expect(sumRange(kettlebell, new Date(2026, 11, 7), new Date(2026, 11, 13))).toBe(72);
  });
  test("projection lands 5 days out", () => {
    expect(projectGoalDate(290, 300, 2, new Date(2026, 0, 1)).getDate()).toBe(6);
  });
});
