import { type KbLevel } from "./kettlebell";

/** One profile update recalibrates goals without touching activity or history. */
export const recalibrationPatch = (goal: number, year: number, plan: { level: KbLevel; workouts: number } | null) => ({
  yearly_goal: goal,
  onboarded: true,
  goal_set_year: year,
  ...(plan ? { kb_level: plan.level, kb_workouts_per_week: plan.workouts } : {}),
});