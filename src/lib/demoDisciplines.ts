import { addDays, startOfWeek, subWeeks } from "date-fns";
import { dayKey, DEFAULT_WORKOUTS_PER_WEEK, KB_LEVEL_MINUTES, type DemoEntries, type KbLevel } from "./kettlebell";

/** Demo sandboxes share the kettlebell model with the live tab; only the sample data is demo-specific. */
export * from "./kettlebell";

/** Sample data for current and previous week: full workouts (level minutes), never in the future. */
export const buildSampleData = (today: Date, level: KbLevel = "beginner", workoutsPerWeek = DEFAULT_WORKOUTS_PER_WEEK) => {
  const pushups: DemoEntries = {};
  const kettlebell: DemoEntries = {};
  const pu = [112, 118, 110, 120, 115, 111, 117];
  const kbDays = workoutsPerWeek >= 3 ? [[0, 2, 4], [1, 3, 5]] : [[0, 3], [1, 4]];
  const thisWeek = startOfWeek(today, { weekStartsOn: 1 });
  [subWeeks(thisWeek, 1), thisWeek].forEach((start, w) => {
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, i);
      if (d > today) continue;
      pushups[dayKey(d)] = pu[i];
      if (kbDays[w].includes(i)) kettlebell[dayKey(d)] = KB_LEVEL_MINUTES[level];
    }
  });
  return { pushups, kettlebell };
};
