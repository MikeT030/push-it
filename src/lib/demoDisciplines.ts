import { addDays, format, startOfWeek, subWeeks } from "date-fns";

export type Discipline = "pushups" | "kettlebell";
export type DemoEntries = Record<string, number>; // yyyy-MM-dd -> PU or kettlebell minutes
export type KbLevel = "beginner" | "athlete" | "expert";
export type KbStyle = "circuit" | "sets";

/** 1 interval = 40s work + 20s rest = 1 kettlebell minute. */
export const DEFAULT_MINUTE_FACTOR = 10; // 1 kettlebell minute = 10 PU
export const DEFAULT_PU_DAILY_TARGET = 111;
export const DEFAULT_WORKOUTS_PER_WEEK = 2;
export const PU_DAILY_CAP = 1000;
export const WEEKS_PER_YEAR = 50;
export const KB_LEVEL_MINUTES: Record<KbLevel, number> = { beginner: 18, athlete: 24, expert: 30 };
export const KB_SET_MINUTES: Record<KbLevel, number> = { beginner: 3, athlete: 4, expert: 5 };
export const KB_CIRCUIT_MINUTES = 6;

export const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

export const kbStep = (level: KbLevel, style: KbStyle) => (style === "circuit" ? KB_CIRCUIT_MINUTES : KB_SET_MINUTES[level]);

export const kbTargets = (level: KbLevel, workoutsPerWeek: number) => {
  const daily = KB_LEVEL_MINUTES[level];
  const weekly = daily * workoutsPerWeek;
  return { daily, weekly, yearly: weekly * WEEKS_PER_YEAR };
};

/** Push-ups move by 10 (0..1000); kettlebell by `step` minutes, never below 0. */
export const adjustEntry = (discipline: Discipline, current: number, direction: 1 | -1, step = KB_CIRCUIT_MINUTES) => {
  if (discipline === "pushups") {
    const s = direction < 0 && current < 10 ? current : 10;
    return Math.max(0, Math.min(PU_DAILY_CAP, current + direction * s));
  }
  return Math.max(0, current + direction * step);
};

export const toPU = (pushups: number, kbMinutes: number, factor: number) => pushups + kbMinutes * factor;

export const sumRange = (entries: DemoEntries, from: Date, to: Date) => {
  let total = 0;
  for (let d = new Date(from); d <= to; d = addDays(d, 1)) total += entries[dayKey(d)] ?? 0;
  return total;
};

export const sumYear = (entries: DemoEntries, year: number) =>
  Object.entries(entries).reduce((s, [k, v]) => (k.startsWith(`${year}-`) ? s + v : s), 0);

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

export const projectGoalDate = (total: number, goal: number, perDay: number, today: Date) => {
  if (total >= goal) return today;
  if (perDay <= 0) return null;
  return addDays(today, Math.ceil((goal - total) / perDay));
};

export const formatHours = (minutes: number) => {
  const h = minutes / 60;
  return `${Number.isInteger(h) ? h : h.toFixed(1)} h`;
};
