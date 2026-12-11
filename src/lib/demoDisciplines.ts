import { addDays, format, startOfWeek, subWeeks } from "date-fns";

export type Discipline = "pushups" | "kettlebell";
export type DemoEntries = Record<string, number>; // yyyy-MM-dd -> count (PU or rounds)

export const DEFAULT_ROUND_FACTOR = 60; // 1 kettlebell round = 60 PU
export const DEFAULT_KB_WEEKLY_TARGET = 6;
export const DEFAULT_PU_DAILY_TARGET = 111;
export const KB_YEARLY_GOAL = 300;
export const PU_DAILY_CAP = 1000;

export const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

/** Apply a tap: push-ups move by 10 (0..1000), kettlebell by 1 round (never below 0). */
export const adjustEntry = (discipline: Discipline, current: number, direction: 1 | -1) => {
  if (discipline === "pushups") {
    const step = direction < 0 && current < 10 ? current : 10;
    return Math.max(0, Math.min(PU_DAILY_CAP, current + direction * step));
  }
  return Math.max(0, current + direction);
};

export const toPU = (pushups: number, rounds: number, factor: number) => pushups + rounds * factor;

export const sumRange = (entries: DemoEntries, from: Date, to: Date) => {
  let total = 0;
  for (let d = new Date(from); d <= to; d = addDays(d, 1)) total += entries[dayKey(d)] ?? 0;
  return total;
};

export const sumYear = (entries: DemoEntries, year: number) =>
  Object.entries(entries).reduce((s, [k, v]) => (k.startsWith(`${year}-`) ? s + v : s), 0);

/** Deterministic sample data for the current and previous week, never in the future. */
export const buildSampleData = (today: Date) => {
  const pushups: DemoEntries = {};
  const kettlebell: DemoEntries = {};
  const pu = [112, 118, 110, 120, 115, 111, 117];
  const kbDays = [[0, 3], [1, 4, 6]]; // prev week: Mon/Thu; this week: Tue/Fri/Sun
  const thisWeek = startOfWeek(today, { weekStartsOn: 1 });
  [subWeeks(thisWeek, 1), thisWeek].forEach((start, w) => {
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, i);
      if (d > today) continue;
      pushups[dayKey(d)] = pu[i];
      if (kbDays[w].includes(i)) kettlebell[dayKey(d)] = 3;
    }
  });
  return { pushups, kettlebell };
};

/** Projected date to hit goal from average per active day so far, or null. */
export const projectGoalDate = (total: number, goal: number, perDay: number, today: Date) => {
  if (total >= goal) return today;
  if (perDay <= 0) return null;
  return addDays(today, Math.ceil((goal - total) / perDay));
};
