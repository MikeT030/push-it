import { addDays, differenceInDays, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, startOfYear, subDays } from "date-fns";
import { dayKey, kbTargets, toPU, type DemoEntries, type KbLevel } from "./demoDisciplines";

export type WePushMode = "pushups" | "combined" | "kettlebell";
export type WePushPeriod = "year" | "week" | "month";
export type TargetPeriod = "day" | "week" | "month" | "year";

export interface DemoGroupMember {
  id: string;
  name: string;
  avatar: string;
  pushupDailyTarget: number;
  kbLevel?: KbLevel;
  kbWorkouts?: number;
}

export interface DemoMemberActivity {
  pushups: DemoEntries;
  kettlebell: DemoEntries;
}

export type DemoGroupData = Record<string, DemoMemberActivity>;

export const DEMO_GROUP_MEMBERS: DemoGroupMember[] = [
  { id: "demo-e", name: "E", avatar: "elephant", pushupDailyTarget: 120 },
  { id: "demo-michi", name: "Michi", avatar: "tiger", pushupDailyTarget: 180, kbLevel: "beginner", kbWorkouts: 2 },
  { id: "demo-martin", name: "Martin", avatar: "gorilla", pushupDailyTarget: 150 },
  { id: "demo-thomas", name: "Thomas", avatar: "wolf", pushupDailyTarget: 220, kbLevel: "expert", kbWorkouts: 3 },
  { id: "demo-fox", name: "Fox", avatar: "fox", pushupDailyTarget: 140, kbLevel: "beginner", kbWorkouts: 2 },
];

export const periodRange = (period: WePushPeriod, today: Date) => {
  if (period === "week") return { start: startOfWeek(today, { weekStartsOn: 1 }), end: endOfWeek(today, { weekStartsOn: 1 }) };
  if (period === "month") return { start: startOfMonth(today), end: endOfMonth(today) };
  return { start: startOfYear(today), end: new Date(today.getFullYear(), 11, 31) };
};

export const sumActivity = (entries: DemoEntries, start: Date, end: Date) => {
  let total = 0;
  for (let day = new Date(start); day <= end; day = addDays(day, 1)) total += entries[dayKey(day)] ?? 0;
  return total;
};

export const activeDays = (entries: DemoEntries, start: Date, end: Date) => {
  let days = 0;
  for (let day = new Date(start); day <= end; day = addDays(day, 1)) if ((entries[dayKey(day)] ?? 0) > 0) days++;
  return days;
};

export const modeTotal = (pushups: number, kettlebell: number, mode: WePushMode, factor: number) =>
  mode === "pushups" ? pushups : mode === "kettlebell" ? kettlebell : toPU(pushups, kettlebell, factor);

export const memberTarget = (member: DemoGroupMember, mode: WePushMode, period: TargetPeriod, factor: number) => {
  const puDays = period === "day" ? 1 : period === "week" ? 7 : period === "year" ? 365 : 30;
  const pushups = mode === "kettlebell" ? 0 : member.pushupDailyTarget * puDays;
  let kettlebell = 0;
  if (mode !== "pushups" && member.kbLevel && member.kbWorkouts) {
    const targets = kbTargets(member.kbLevel, member.kbWorkouts);
    const minutes = period === "day" ? targets.daily : period === "week" ? targets.weekly : period === "year" ? targets.yearly : Math.round(targets.weekly * (30 / 7));
    kettlebell = mode === "kettlebell" ? minutes : minutes * factor;
  }
  return pushups + kettlebell;
};

export const groupTarget = (members: DemoGroupMember[], mode: WePushMode, period: TargetPeriod, factor: number) =>
  members.reduce((sum, member) => sum + memberTarget(member, mode, period, factor), 0);

export interface DemoRankingRow {
  member: DemoGroupMember;
  pushups: number;
  kettlebell: number;
  total: number;
  days: number;
  average: number;
  target: number;
  targetPercent: number;
}

export const rankDemoMembers = (
  members: DemoGroupMember[], data: DemoGroupData, mode: WePushMode,
  period: WePushPeriod, today: Date, factor: number,
): DemoRankingRow[] => {
  const { start, end } = periodRange(period, today);
  return members.map((member) => {
    const activity = data[member.id] ?? { pushups: {}, kettlebell: {} };
    const pushups = sumActivity(activity.pushups, start, end);
    const kettlebell = sumActivity(activity.kettlebell, start, end);
    const total = modeTotal(pushups, kettlebell, mode, factor);
    const relevantEntries = mode === "kettlebell" ? activity.kettlebell : activity.pushups;
    const days = activeDays(relevantEntries, start, end);
    const target = memberTarget(member, mode, period, factor);
    return { member, pushups, kettlebell, total, days, average: days ? total / days : 0, target, targetPercent: target ? (total / target) * 100 : 0 };
  }).filter((row) => row.total > 0).sort((a, b) => b.total - a.total);
};

export const nonKettlebellMembers = (members: DemoGroupMember[], data: DemoGroupData, period: WePushPeriod, today: Date) => {
  const { start, end } = periodRange(period, today);
  return members.filter((member) => sumActivity(data[member.id]?.kettlebell ?? {}, start, end) === 0).map((member) => member.name);
};

export const currentStreak = (entries: DemoEntries, today: Date) => {
  let cursor = (entries[dayKey(today)] ?? 0) > 0 ? new Date(today) : subDays(today, 1);
  let streak = 0;
  while ((entries[dayKey(cursor)] ?? 0) > 0) {
    streak++;
    cursor = subDays(cursor, 1);
  }
  return streak;
};

export const buildDemoGroupSample = (today: Date): DemoGroupData => {
  const data: DemoGroupData = {};
  const start = startOfYear(today);
  const days = differenceInDays(today, start);
  const streaks = [12, 8, 21, 5, 15];
  DEMO_GROUP_MEMBERS.forEach((member, memberIndex) => {
    const pushups: DemoEntries = {};
    const kettlebell: DemoEntries = {};
    for (let i = 0; i <= days; i++) {
      const date = addDays(start, i);
      const key = dayKey(date);
      const resting = (i + memberIndex * 3) % (11 + memberIndex) === 0;
      if (!resting) pushups[key] = 100 + ((i * 37 + memberIndex * 43) % 151);
      if (member.kbLevel && member.kbWorkouts) {
        const weekday = Number(format(date, "i"));
        const workoutDays = member.kbWorkouts === 3 ? [1, 3, 5] : [2, 5];
        if (workoutDays.includes(weekday)) kettlebell[key] = kbTargets(member.kbLevel, member.kbWorkouts).daily;
      }
    }
    for (let i = 0; i < streaks[memberIndex]; i++) {
      const key = dayKey(subDays(today, i));
      if (!pushups[key]) pushups[key] = 100 + ((i * 29 + memberIndex * 47) % 151);
    }
    delete pushups[dayKey(subDays(today, streaks[memberIndex]))];
    data[member.id] = { pushups, kettlebell };
  });
  return data;
};

export const emptyDemoGroupData = (): DemoGroupData =>
  Object.fromEntries(DEMO_GROUP_MEMBERS.map((member) => [member.id, { pushups: {}, kettlebell: {} }]));
