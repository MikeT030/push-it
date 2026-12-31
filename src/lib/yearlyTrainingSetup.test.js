import { expect, test } from "bun:test";
import { YEARLY_KB_OPTIONS, trainingOptionTargets, trainingSetupArgs } from "./yearlyTrainingSetup";

test("selected weekly kettlebell goals match the live cards exactly", () => {
  expect(YEARLY_KB_OPTIONS.map(o => trainingOptionTargets(o).weekly)).toEqual([36, 54, 72]);
  expect(trainingSetupArgs(29930, YEARLY_KB_OPTIONS[1])).toEqual({ _goal: 29930, _kb_level: "beginner", _kb_workouts: 3 });
});
test("skipping kettlebell preserves existing settings rather than inventing a goal", () => {
  expect(trainingSetupArgs(29930, null)).toEqual({ _goal: 29930, _kb_level: null, _kb_workouts: null });
});