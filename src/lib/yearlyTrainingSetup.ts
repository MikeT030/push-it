import { kbTargets, type KbLevel } from "./kettlebell";

/** Use the live training model: no demo-only goals or approximate settings. */
export const YEARLY_KB_OPTIONS: { level: KbLevel; workouts: number; label: string }[] = [
  { level: "beginner", workouts: 2, label: "2 workouts × 18 min" },
  { level: "beginner", workouts: 3, label: "3 workouts × 18 min" },
  { level: "athlete", workouts: 3, label: "3 workouts × 24 min" },
];

export const trainingSetupArgs = (goal: number, option: typeof YEARLY_KB_OPTIONS[number] | null) => ({
  _goal: goal,
  _kb_level: option?.level ?? null,
  _kb_workouts: option?.workouts ?? null,
});

export const trainingOptionTargets = (option: typeof YEARLY_KB_OPTIONS[number]) => kbTargets(option.level, option.workouts);

/** Display only: convert an existing minute target without changing the training model. */
export const projectedWorkoutCount = (yearlyMinutes: number, minutesPerWorkout: number) =>
  Math.round(yearlyMinutes / minutesPerWorkout);
