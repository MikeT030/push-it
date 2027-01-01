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
