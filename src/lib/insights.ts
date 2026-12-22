import { differenceInCalendarDays, format, getDay, parseISO, startOfMonth, startOfWeek } from "date-fns";

export type InsightEntry = { date: string; user_id: string; count: number };

/** Inclusive ISO date range (yyyy-MM-dd). Omit it to use the full history passed in. */
export type InsightRange = { start: string; end: string };

export type Insights = {
  bestDay: { count: number; date: string };
  bestWeek: { count: number; key: string };
  bestMonth: { count: number; key: string };
  dailyWins: number;
  weeklyWins: number;
  monthlyWins: number;
  dailyWinKeys: string[];
  weeklyWinKeys: string[];
  monthlyWinKeys: string[];
  weekdayAvg: number[];
  maxAvg: number;
  total: number;
  avgPerDay: number;
  daysLogged: number;
  bestStreak: number;
  hasData: boolean;
};

const isoDay = (value: string) => value.slice(0, 10);

/** Calendar days in a period, counting both the first and the last day. */
export const challengeDays = (start: string, end: string): number =>
  Math.max(0, differenceInCalendarDays(parseISO(isoDay(end)), parseISO(isoDay(start))) + 1);

/** Percentage shown on a reached goal: never below 100, the real value above it. */
export const goalPercent = (total: number, goal: number): number =>
  goal > 0 ? Math.max(100, Math.round((total / goal) * 100)) : 100;

/** Only the newest challenge (first of the newest year that has one) starts expanded. */
export const defaultOpenChallengeId = (years: { challenges: { id: string }[] }[]): string | null =>
  years.find((y) => y.challenges.length > 0)?.challenges[0].id ?? null;

export const computeInsights = (
  entries: InsightEntry[],
  userId: string | null | undefined,
  range?: InsightRange,
): Insights | null => {
  if (!userId) return null;

  const start = range ? isoDay(range.start) : null;
  const end = range ? isoDay(range.end) : null;
  // Entries outside the range are dropped first, so weeks and months that are
  // only partly inside the period count just their days inside it.
  const scoped = range
    ? entries.filter((e) => e.date >= start! && e.date <= end!)
    : entries;

  const userEntries = scoped.filter((e) => e.user_id === userId && e.count > 0);

  // ---- Personal bests ----
  let bestDay = { count: 0, date: "" };
  userEntries.forEach((e) => {
    if (e.count > bestDay.count) bestDay = { count: e.count, date: e.date };
  });

  const weekTotalsUser = new Map<string, number>();
  const monthTotalsUser = new Map<string, number>();
  userEntries.forEach((e) => {
    const d = parseISO(e.date);
    const wKey = format(startOfWeek(d, { weekStartsOn: 1 }), "yyyy-MM-dd");
    const mKey = format(startOfMonth(d), "yyyy-MM");
    weekTotalsUser.set(wKey, (weekTotalsUser.get(wKey) ?? 0) + e.count);
    monthTotalsUser.set(mKey, (monthTotalsUser.get(mKey) ?? 0) + e.count);
  });

  let bestWeek = { count: 0, key: "" };
  weekTotalsUser.forEach((v, k) => { if (v > bestWeek.count) bestWeek = { count: v, key: k }; });
  let bestMonth = { count: 0, key: "" };
  monthTotalsUser.forEach((v, k) => { if (v > bestMonth.count) bestMonth = { count: v, key: k }; });

  // ---- Winner counts (group-wide) ----
  const dailyTotals = new Map<string, Map<string, number>>();
  const weeklyTotals = new Map<string, Map<string, number>>();
  const monthlyTotals = new Map<string, Map<string, number>>();
  scoped.forEach((e) => {
    if (!e.count) return;
    const d = parseISO(e.date);
    const wKey = format(startOfWeek(d, { weekStartsOn: 1 }), "yyyy-MM-dd");
    const mKey = format(startOfMonth(d), "yyyy-MM");
    const addTo = (map: Map<string, Map<string, number>>, key: string) => {
      if (!map.has(key)) map.set(key, new Map());
      const inner = map.get(key)!;
      inner.set(e.user_id, (inner.get(e.user_id) ?? 0) + e.count);
    };
    addTo(dailyTotals, e.date);
    addTo(weeklyTotals, wKey);
    addTo(monthlyTotals, mKey);
  });

  const countWins = (totals: Map<string, Map<string, number>>) => {
    const wonKeys: string[] = [];
    totals.forEach((inner, key) => {
      let max = 0;
      let winners: string[] = [];
      inner.forEach((v, uid) => {
        if (v > max) { max = v; winners = [uid]; }
        else if (v === max) winners.push(uid);
      });
      if (winners.includes(userId) && max > 0) wonKeys.push(key);
    });
    return wonKeys;
  };

  const dailyWinKeys = countWins(dailyTotals);
  const weeklyWinKeys = countWins(weeklyTotals);
  const monthlyWinKeys = countWins(monthlyTotals);

  // ---- Weekday distribution ----
  const weekdayTotals = new Array(7).fill(0) as number[]; // Mon..Sun
  const weekdayCounts = new Array(7).fill(0) as number[];
  userEntries.forEach((e) => {
    const idx = (getDay(parseISO(e.date)) + 6) % 7; // Mon=0..Sun=6
    weekdayTotals[idx] += e.count;
    weekdayCounts[idx] += 1;
  });
  const weekdayAvg = weekdayTotals.map((t, i) => (weekdayCounts[i] ? t / weekdayCounts[i] : 0));
  const maxAvg = Math.max(...weekdayAvg, 1);

  // ---- Consistency ----
  const perDay = new Map<string, number>();
  userEntries.forEach((e) => perDay.set(e.date, (perDay.get(e.date) ?? 0) + e.count));
  const days = Array.from(perDay.keys()).sort();
  const total = userEntries.reduce((sum, e) => sum + e.count, 0);
  let bestStreak = 0;
  let run = 0;
  days.forEach((day, i) => {
    run = i > 0 && differenceInCalendarDays(parseISO(day), parseISO(days[i - 1])) === 1 ? run + 1 : 1;
    if (run > bestStreak) bestStreak = run;
  });
  // Average over every calendar day of the period (rest days included); without
  // a range, over the span from the first to the last logged day.
  const spanDays = range
    ? challengeDays(start!, end!)
    : days.length > 0 ? challengeDays(days[0], days[days.length - 1]) : 0;

  return {
    bestDay,
    bestWeek,
    bestMonth,
    dailyWins: dailyWinKeys.length,
    weeklyWins: weeklyWinKeys.length,
    monthlyWins: monthlyWinKeys.length,
    dailyWinKeys,
    weeklyWinKeys,
    monthlyWinKeys,
    weekdayAvg,
    maxAvg,
    total,
    avgPerDay: spanDays > 0 ? Math.round(total / spanDays) : 0,
    daysLogged: days.length,
    bestStreak,
    hasData: userEntries.length > 0,
  };
};
