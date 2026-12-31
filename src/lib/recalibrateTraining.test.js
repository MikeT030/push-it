import { expect, test } from "bun:test";
import { recalibrationPatch } from "./recalibrateTraining";

test("recalibration saves the push-up goal and selected kettlebell plan together", () => {
  expect(recalibrationPatch(29930, 2027, { level: "beginner", workouts: 3 })).toEqual({
    yearly_goal: 29930, onboarded: true, goal_set_year: 2027, kb_level: "beginner", kb_workouts_per_week: 3,
  });
});

test("keeping the kettlebell plan leaves its settings and workout style untouched", () => {
  expect(recalibrationPatch(18000, 2028, null)).toEqual({ yearly_goal: 18000, onboarded: true, goal_set_year: 2028 });
  expect(recalibrationPatch(18000, 2028, { level: "athlete", workouts: 3 })).not.toHaveProperty("kb_style");
});