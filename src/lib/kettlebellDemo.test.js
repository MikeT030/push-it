import { describe, expect, test } from "bun:test";
import { combinedPU, weeklyTarget, percentOf } from "./kettlebellDemo";

describe("kettlebell demo maths", () => {
  test("1 round counts as factor PU", () => {
    expect(combinedPU({ pushUps: 80, rounds: 1 }, 40)).toBe(120);
  });
  test("factor change recalculates", () => {
    expect(combinedPU({ pushUps: 0, rounds: 3 }, 50)).toBe(150);
  });
  test("weekly target is daily × 7", () => {
    expect(weeklyTarget(111)).toBe(777);
  });
  test("percent of target", () => {
    expect(percentOf(120, 111)).toBe(108);
  });
});
