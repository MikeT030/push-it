import { describe, expect, test } from "bun:test";
import { adjustEntry, buildSampleData, toPU, sumRange, DEFAULT_ROUND_FACTOR, projectGoalDate } from "./demoDisciplines";

describe("demo disciplines", () => {
  test("1 round = 60 PU by default: 120 push-ups + 1 round = 180 PU", () => {
    expect(toPU(120, 1, DEFAULT_ROUND_FACTOR)).toBe(180);
  });
  test("changing the factor changes the combined total", () => {
    expect(toPU(0, 2, 40)).toBe(80);
  });
  test("kettlebell tap adds one round and minus never goes below 0", () => {
    expect(adjustEntry("kettlebell", 2, 1)).toBe(3);
    expect(adjustEntry("kettlebell", 0, -1)).toBe(0);
  });
  test("push-ups move by 10 and cap at 1,000", () => {
    expect(adjustEntry("pushups", 995, 1)).toBe(1000);
    expect(adjustEntry("pushups", 7, -1)).toBe(0);
  });
  test("sample data: no future days, 3 rounds per kettlebell day", () => {
    const today = new Date(2026, 11, 11); // Friday
    const { pushups, kettlebell } = buildSampleData(today);
    expect(Object.keys(pushups).every((k) => k <= "2026-12-11")).toBe(true);
    expect(Object.values(kettlebell).every((v) => v === 3)).toBe(true);
    expect(sumRange(kettlebell, new Date(2026, 11, 7), new Date(2026, 11, 13))).toBe(6);
  });
  test("projection: 300-round goal, 290 done at 2/day lands 5 days out", () => {
    const d = projectGoalDate(290, 300, 2, new Date(2026, 0, 1));
    expect(d.getDate()).toBe(6);
  });
});
