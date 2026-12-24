import { describe, expect, test } from "bun:test";
import { lastWorkoutIndicator } from "./kettlebell";

const today = new Date(2026, 11, 24, 13, 30);
const workout = (date, minutes = 18) => ({ date, minutes });
describe("Last workout indicator", () => {
  test("yesterday shows minutes and Yesterday", () => {
    expect(lastWorkoutIndicator(workout("2026-12-23"), today)).toEqual({ value: "18", dateLabel: "Yesterday" });
  });
  test("two through six calendar days show a weekday", () => {
    expect(lastWorkoutIndicator(workout("2026-12-22"), today).dateLabel).toBe("Tue");
    expect(lastWorkoutIndicator(workout("2026-12-18"), today).dateLabel).toBe("Fri");
  });
  test("seven or more days show a short date", () => {
    expect(lastWorkoutIndicator(workout("2026-12-17"), today).dateLabel).toBe("Dec 17");
    expect(lastWorkoutIndicator(workout("2026-12-12"), today).dateLabel).toBe("Dec 12");
  });
  test("prior years remain eligible and Jan 1 uses calendar days", () => {
    expect(lastWorkoutIndicator(workout("2025-12-12"), today).dateLabel).toBe("Dec 12");
    expect(lastWorkoutIndicator(workout("2026-12-31"), new Date(2027, 0, 1)).dateLabel).toBe("Yesterday");
  });
  test("today, future, zero and missing workouts never repeat today", () => {
    for (const w of [null, workout("2026-12-24"), workout("2026-12-25"), workout("2026-12-23", 0)]) {
      expect(lastWorkoutIndicator(w, today)).toEqual({ value: "–", dateLabel: "No workout yet" });
    }
  });
  test("teaser always hides workout data", () => {
    expect(lastWorkoutIndicator(workout("2026-12-23"), today, true)).toEqual({ value: "–", dateLabel: "Starts Jan 1" });
  });
});