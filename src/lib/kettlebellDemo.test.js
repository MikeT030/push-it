import { describe, expect, test } from "bun:test";
import {
  DEFAULT_KETTLEBELL_FACTOR,
  combinedPU,
  weeklyTarget,
  percentOf,
} from "./kettlebellDemo";

describe("kettlebell demo maths", () => {
  test("default conversion factor is 1 round = 60 PU", () => {
    expect(DEFAULT_KETTLEBELL_FACTOR).toBe(60);
    expect(combinedPU({ pushUps: 0, rounds: 1 }, DEFAULT_KETTLEBELL_FACTOR)).toBe(60);
  });
  test("1 round counts as factor PU", () => {
    expect(combinedPU({ pushUps: 80, rounds: 1 }, DEFAULT_KETTLEBELL_FACTOR)).toBe(140);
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
