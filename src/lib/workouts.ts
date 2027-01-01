/** One workout per member and date with positive minutes, within inclusive bounds. */
export const countWorkouts = (entries: { user_id?: string; date: string; minutes: number }[], start: string, end: string) =>
  new Set(entries.filter(e => e.minutes > 0 && e.date >= start && e.date <= end).map(e => `${e.user_id ?? "self"}|${e.date}`)).size;
export const workoutLabel = (count: number) => `${count.toLocaleString()} ${count === 1 ? "workout" : "workouts"}`;
