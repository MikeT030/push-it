import { expect, test } from "bun:test";
import { YEARLY_KB_OPTIONS, trainingOptionTargets, trainingSetupArgs, projectedWorkoutCount } from "./yearlyTrainingSetup";

test("selected weekly kettlebell goals match the live cards exactly", () => {
  expect(YEARLY_KB_OPTIONS.map(o => trainingOptionTargets(o).weekly)).toEqual([36, 54, 72]);
  expect(trainingSetupArgs(29930, YEARLY_KB_OPTIONS[1])).toEqual({ _goal: 29930, _kb_level: "beginner", _kb_workouts: 3 });
});
test("skipping kettlebell preserves existing settings rather than inventing a goal", () => {
  expect(trainingSetupArgs(29930, null)).toEqual({ _goal: 29930, _kb_level: null, _kb_workouts: null });
});

test("displayed workout projections convert existing yearly minutes without changing targets", () => {
  const targets = YEARLY_KB_OPTIONS.map(trainingOptionTargets);
  expect(targets.map(t => t.yearly)).toEqual([1800, 2700, 3600]);
  expect(targets.map(t => projectedWorkoutCount(t.yearly, t.daily))).toEqual([100, 150, 150]);
});

test("custom workout projection rounds existing minutes using 18 minutes per workout", () => {
  expect(projectedWorkoutCount(1000, 18)).toBe(56);
  expect(projectedWorkoutCount(0, 18)).toBe(0);
});
