import { addDays } from "date-fns";

/** One workout per member and date with positive minutes, within inclusive bounds. */
export const countWorkouts = (entries: { user_id?: string; date: string; minutes: number }[], start: string, end: string) =>
  new Set(entries.filter(e => e.minutes > 0 && e.date >= start && e.date <= end).map(e => `${e.user_id ?? "self"}|${e.date}`)).size;
export const workoutLabel = (count: number) => `${count.toLocaleString()} ${count === 1 ? "workout" : "workouts"}`;

/** Percentage of planned workouts completed; zero when no workout target exists. */
export const workoutProgress = (workouts: number, targetWorkouts: number) =>
  targetWorkouts > 0 ? Math.round((workouts / targetWorkouts) * 100) : 0;

/** Workouts still to complete, never below zero when the goal is exceeded. */
export const remainingWorkouts = (goalWorkouts: number, completedWorkouts: number) =>
  Math.max(0, goalWorkouts - completedWorkouts);

/** Project yearly workout goal date from the user's planned weekly pace. */
export const projectWorkoutGoalDate = (completedWorkouts: number, goalWorkouts: number, workoutsPerWeek: number, today: Date) => {
  if (completedWorkouts <= 0 || workoutsPerWeek <= 0) return null;
  if (completedWorkouts >= goalWorkouts) return today;
  return addDays(today, Math.ceil(((goalWorkouts - completedWorkouts) * 7) / workoutsPerWeek));
};

/** Compare completed workouts to the year-to-date expected workout count. */
export const workoutPaceStatus = (completedWorkouts: number, goalWorkouts: number, dayOfYear: number, daysInYear: number) => {
  const expected = daysInYear > 0 ? Math.min(goalWorkouts, Math.round((dayOfYear / daysInYear) * goalWorkouts)) : 0;
  const status: "on" | "ahead" | "behind" = completedWorkouts === expected ? "on" : completedWorkouts > expected ? "ahead" : "behind";
  return { status, diff: Math.abs(completedWorkouts - expected), expected };
};
