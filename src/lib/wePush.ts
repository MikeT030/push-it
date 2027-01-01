import { differenceInCalendarDays, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, subDays } from "date-fns";
import { kbTargets, DEFAULT_MINUTE_FACTOR, toPU, type KbLevel } from "./kettlebell";
import { yearStartIso, yearEndIso } from "./challengeYear";

export type GroupMode = "pushups" | "combined" | "kettlebell";
export type GroupPeriod = "alltime" | "weekly" | "monthly";
export const GROUP_MODES: GroupMode[] = ["pushups", "combined", "kettlebell"];
export const groupModeLabel = (mode: GroupMode) => mode === "pushups" ? "Push-ups" : mode === "combined" ? "Combined" : "Kettlebell";
export interface TrainingEntry { user_id: string; date: string; count: number }
export interface KettlebellEntry { user_id: string; date: string; minutes: number }
export interface TrainingProfile { id: string; display_name: string | null; avatar_url: string | null; yearly_goal: number; kb_level?: KbLevel; kb_workouts_per_week?: number }
export const trainingTotal = (pushups: number, minutes: number, mode: GroupMode) => mode === "pushups" ? pushups : mode === "kettlebell" ? minutes : toPU(pushups, minutes, DEFAULT_MINUTE_FACTOR);
export const kbPeriodTarget = (profile: TrainingProfile, period: "day" | "week" | "month" | "year", today: Date) => {
  if (!profile.kb_level || !profile.kb_workouts_per_week) return 0;
  const t = kbTargets(profile.kb_level, profile.kb_workouts_per_week);
  return period === "day" ? t.daily : period === "week" ? t.weekly : period === "year" ? t.yearly : t.weekly * endOfMonth(today).getDate() / 7;
};
export const groupPeriodRange = (period: GroupPeriod, today: Date, year: number) => {
  const start = period === "weekly" ? format(startOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd") : period === "monthly" ? format(startOfMonth(today), "yyyy-MM-dd") : yearStartIso(year);
  const end = period === "weekly" ? format(endOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd") : period === "monthly" ? format(endOfMonth(today), "yyyy-MM-dd") : yearEndIso(year);
  return { start: start < yearStartIso(year) ? yearStartIso(year) : start, end: end > yearEndIso(year) ? yearEndIso(year) : end };
};
export interface TrainingRank {
  profile: TrainingProfile; pushups: number; minutes: number; total: number; workouts: number;
  days: number; pushupDays: number; average: number; streak: number; target: number; yearlyTarget: number; percent: number;
}
export const rankTraining = (profiles: TrainingProfile[], pu: TrainingEntry[], kb: KettlebellEntry[], mode: GroupMode, period: GroupPeriod, today: Date, year: number): TrainingRank[] => {
  const { start, end } = groupPeriodRange(period, today, year);
  const targetPeriod = period === "alltime" ? "year" : period === "weekly" ? "week" : "month";
  return profiles.map(profile => {
    const pushups = pu.filter(e => e.user_id === profile.id && e.date >= start && e.date <= end && e.count > 0);
    const minutes = kb.filter(e => e.user_id === profile.id && e.date >= start && e.date <= end && e.minutes > 0);
    const pushupTotal = pushups.reduce((s, e) => s + e.count, 0);
    const kbTotal = minutes.reduce((s, e) => s + e.minutes, 0);
    const puDates = new Set(pushups.map(e => e.date));
    const kbDates = new Set(minutes.map(e => e.date));
    const dates = mode === "pushups" ? puDates : mode === "kettlebell" ? kbDates : new Set([...puDates, ...kbDates]);
    // Streak is current-year activity, independent of the leaderboard's period.
    const streakDates = new Set([
      ...pu.filter(e => mode !== "kettlebell" && e.user_id === profile.id && e.count > 0 && e.date >= yearStartIso(year) && e.date <= yearEndIso(year)).map(e => e.date),
      ...kb.filter(e => mode !== "pushups" && e.user_id === profile.id && e.minutes > 0 && e.date >= yearStartIso(year) && e.date <= yearEndIso(year)).map(e => e.date),
    ]);
    let cursor = today, streak = 0;
    if (!streakDates.has(format(cursor, "yyyy-MM-dd"))) cursor = subDays(cursor, 1);
    while (streakDates.has(format(cursor, "yyyy-MM-dd"))) { streak++; cursor = subDays(cursor, 1); }
    const total = trainingTotal(pushupTotal, kbTotal, mode);
    const puTarget = targetPeriod === "year" ? profile.yearly_goal : profile.yearly_goal / 365 * (targetPeriod === "week" ? 7 : endOfMonth(today).getDate());
    const target = trainingTotal(puTarget, kbPeriodTarget(profile, targetPeriod, today), mode);
    return { profile, pushups: pushupTotal, minutes: kbTotal, total, workouts: kbDates.size, days: dates.size, pushupDays: puDates.size,
      average: dates.size ? total / dates.size : 0, streak, target, yearlyTarget: trainingTotal(profile.yearly_goal, kbPeriodTarget(profile, "year", today), mode), percent: target > 0 ? total / target * 100 : 0 };
  }).filter(r => r.total > 0).sort((a, b) => b.total - a.total || (a.profile.display_name ?? "").localeCompare(b.profile.display_name ?? "") || a.profile.id.localeCompare(b.profile.id));
};
export interface GroupTraining {
  mode: GroupMode; entries: TrainingEntry[]; pushups: TrainingEntry[]; kettlebell: KettlebellEntry[];
  dayTarget: number; weeklyKbTarget: number; weeklyKbWorkoutsTarget: number; puMemberCount: number; memberCount: number;
  dayMemberTargets: Map<string, number>; total: number; yearlyTarget: number; averageProgress: number; onTrack: number;
  workouts: number; averagePerDay: number; averageMinutesPerWeek: number;
}
/** Read-only projection. Original logs and push-up targets are never written or converted. */
export const groupTraining = (profiles: TrainingProfile[], pushups: TrainingEntry[], kettlebell: KettlebellEntry[], mode: GroupMode, today: Date, year: number): GroupTraining => {
  const pu = pushups.filter(e => e.date >= yearStartIso(year) && e.date <= yearEndIso(year));
  const kb = kettlebell.filter(e => e.date >= yearStartIso(year) && e.date <= yearEndIso(year));
  const cutoff = format(subDays(today, 30), "yyyy-MM-dd"), todayKey = format(today, "yyyy-MM-dd");
  const puIds = new Set(pu.filter(e => e.date >= cutoff && e.date <= todayKey && e.count > 0).map(e => e.user_id));
  const kbIds = new Set(kb.filter(e => e.date >= cutoff && e.date <= todayKey && e.minutes > 0).map(e => e.user_id));
  const active = mode === "pushups" ? puIds : mode === "kettlebell" ? kbIds : new Set([...puIds, ...kbIds]);
  const kbProfiles = mode === "kettlebell" ? profiles : profiles.filter(p => kbIds.has(p.id));
  const sumKb = (period: "day" | "week" | "year") => kbProfiles.reduce((s,p) => s + kbPeriodTarget(p, period, today), 0);
  const merged = new Map<string, TrainingEntry>();
  const add = (e: TrainingEntry) => { const key = `${e.user_id}|${e.date}`; const old = merged.get(key); merged.set(key, { ...e, count: (old?.count ?? 0) + e.count }); };
  if (mode !== "kettlebell") pu.forEach(add);
  if (mode !== "pushups") kb.forEach(e => add({ ...e, count: mode === "kettlebell" ? e.minutes : e.minutes * DEFAULT_MINUTE_FACTOR }));
  const entries = [...merged.values()];
  const total = entries.reduce((s,e) => s + e.count, 0);
  const yearlyRows = rankTraining(profiles, pu, kb, mode, "alltime", today, year);
  const daysElapsed = differenceInCalendarDays(today, new Date(year, 0, 1)) + 1;
  const expected = daysElapsed / 365 * 100;
  const percentages = profiles.filter(p => active.has(p.id)).map(p => yearlyRows.find(r => r.profile.id === p.id)?.percent ?? 0);
  return { mode, entries, pushups: pu, kettlebell: kb,
    dayTarget: trainingTotal(puIds.size * 82, (mode === "kettlebell" ? Math.round(sumKb("week") / 7) : sumKb("day")), mode),
    weeklyKbTarget: sumKb("week"),
    weeklyKbWorkoutsTarget: kbProfiles.reduce((s, p) => s + (p.kb_level && p.kb_workouts_per_week ? p.kb_workouts_per_week : 0), 0),
    puMemberCount: puIds.size, memberCount: active.size,
    dayMemberTargets: new Map(profiles.map(p => [p.id, trainingTotal(p.yearly_goal / 365, (mode === "kettlebell" ? kbPeriodTarget(p,"week",today) / 7 : kbPeriodTarget(p,"day",today)), mode)])),
    total, yearlyTarget: trainingTotal(puIds.size * 82 * 365, sumKb("year"), mode),
    averageProgress: percentages.length ? percentages.reduce((s,p)=>s+p,0)/percentages.length : 0,
    onTrack: percentages.filter(p=>p>=expected).length,
    workouts: new Set(kb.filter(e=>e.minutes>0).map(e=>`${e.user_id}|${e.date}`)).size,
    averagePerDay: daysElapsed > 0 ? Math.round(total / daysElapsed) : 0,
    averageMinutesPerWeek: Math.round(kb.reduce((s,e)=>s+e.minutes,0)/Math.max(1,daysElapsed/7)),
  };
};
export const groupWeeklyTarget = (training: GroupTraining, countableDays: number) => trainingTotal(training.puMemberCount * 82 * countableDays, training.weeklyKbTarget, training.mode);
export const nextGroupMode = (mode: GroupMode, dx: number, dy: number, inScrollable = false) => {
  if (inScrollable || Math.abs(dx) <= 50 || Math.abs(dx) <= Math.abs(dy)*2) return mode;
  return GROUP_MODES[Math.max(0, Math.min(2, GROUP_MODES.indexOf(mode) + (dx < 0 ? 1 : -1)))];
};
