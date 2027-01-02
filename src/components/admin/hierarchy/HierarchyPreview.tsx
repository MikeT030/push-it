import { useQueryClient } from "@tanstack/react-query";
import { AnimatedValue, PreviewTrack as Track } from "./PreviewMotion";
import { createPortal } from "react-dom";
import { useMemo, useState, type ReactNode } from "react";
import { addDays, differenceInCalendarDays, eachDayOfInterval, endOfWeek, format, startOfWeek, subDays } from "date-fns";
import { Layers, Users, Minus, Flame, TrendingUp, ChevronDown, ChevronRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useCalendarYear } from "@/hooks/useCalendarYear";
import { useGroupEntries, useGroupProfiles, useGroupKettlebell, useGroupUserProgress } from "@/hooks/useGroupData";
import { usePushUpData } from "@/hooks/usePushUpData";
import { useKettlebellFlag } from "@/hooks/useKettlebellFlag";
import { useKettlebellData } from "@/hooks/useKettlebellData";
import { challengeToday, yearStartDate, yearStartIso, yearEndIso } from "@/lib/challengeYear";
import { groupTraining, groupWeeklyTarget, rankTraining, groupModeLabel, nextGroupMode, type GroupMode, type GroupPeriod, type GroupTraining } from "@/lib/wePush";
import { kbTargets, lastWorkoutIndicator, DEFAULT_MINUTE_FACTOR } from "@/lib/kettlebell";
import { countWorkouts, workoutLabel, projectWorkoutGoalDate, workoutPaceStatus } from "@/lib/workouts";
import { buildSegments, segmentTooltip } from "@/lib/demoDisciplineConfig";
import { getAvatarById } from "@/data/avatars";
import { MuscleIcon } from "@/components/BottomNav";
import HeaderActionMenu from "@/components/HeaderActionMenu";
import LeaderboardPodium, { type UserProgress } from "@/components/LeaderboardPodium";
import ProgressRing from "@/components/ProgressRing";
import MultiColorTargetIcon from "@/components/MultiColorTargetIcon";
import ProductionCalendar from "./ProductionCalendar";
import WeeklyBarChart from "@/components/WeeklyBarChart";
import { GroupWeeklyBars, GroupHorizontalTierBar } from "@/components/group/GroupTierBar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import MiniGameSelectorLayer from "@/components/MiniGameSelectorLayer";
import BrickBreakerGame from "@/components/BrickBreakerGame";
import SpaceShooterGame from "@/components/SpaceShooterGame";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";
import megaphoneAsset from "@/assets/megaphone.svg.asset.json";
import rocketAsset from "@/assets/rocket.svg.asset.json";
import { readOnlyAction, todayMembers } from "./previewRules";

const fmt = (n: number) => n.toLocaleString();
const formatTargetDiff = (diff: number) => {
  if (diff === 0) return "±0";
  const sign = diff > 0 ? "+" : "−", abs = Math.abs(diff);
  if (abs < 1000) return `${sign}${Math.min(abs, 999)}`;
  const k = abs / 1000;
  if (k >= 100) return `${sign}${Math.round(k)}k`;
  if (k >= 10) return `${sign}${k.toFixed(1).replace(/\.0$/, "")}k`;
  return `${sign}${k.toFixed(2).replace(/\.00$/, "")}k`;
};
const Heading = ({ children }: { children: ReactNode }) => <h3 className="hierarchy-heading hierarchy-card-heading text-xl text-foreground">{children}</h3>;
const Card = ({ children, label }: { children: ReactNode; label: string }) => <section aria-label={label} className="hierarchy-card card-glass animate-slide-up space-y-4">{children}</section>;
const Total = ({ value, target, unit }: { value: number; target: number; unit?: string }) => <span data-testid="preview-total" data-total={value} data-target={target} className="hierarchy-number text-right text-muted-foreground text-sm"><strong className="text-foreground text-xl"><AnimatedValue value={value} /></strong> / {fmt(Math.round(target))}{unit && ` ${unit}`}</span>;
const TargetDiffIcon = ({ diff }: { diff: number }) => <span aria-hidden="true" className="w-5 h-5 shrink-0" style={{ backgroundColor: "#00C3FF", mask: `url(${diff >= 0 ? rocketAsset.url : megaphoneAsset.url}) center / contain no-repeat`, WebkitMask: `url(${diff >= 0 ? rocketAsset.url : megaphoneAsset.url}) center / contain no-repeat` }} />;
const Kpi = ({ label, value, unit, icon, title }: { label: string; value: ReactNode; unit?: string; icon: ReactNode; title?: string }) => <div title={title} className="hierarchy-kpi flex-shrink-0 flex items-start gap-2 min-w-[90px] first:pl-0 last:pr-0">{icon}<div><p className="text-xs text-muted-foreground font-medium whitespace-nowrap">{label}</p><p className="text-xl font-black text-foreground">{value}{unit && <span className="text-sm font-medium text-muted-foreground ml-1">{unit}</span>}</p></div></div>;
const GroupStat = ({ icon, label, value, unit }: { icon: ReactNode; label: string; value: ReactNode; unit?: string }) => <div className="flex-shrink-0 flex items-start gap-2 px-1 min-w-[90px]">{icon}<div><p className="text-xs text-muted-foreground font-medium">{label}</p><p className="text-xl font-black text-foreground">{value}{unit && <span className="text-sm font-medium text-muted-foreground ml-1">{unit}</span>}</p></div></div>;
const GroupStats = ({ training }: { training: GroupTraining }) => {
  if (training.mode === "kettlebell") return <div data-testid="group-stats" className="bg-card/40 rounded-b-2xl px-4"><div data-horizontal-scroll className="flex gap-6 overflow-x-auto py-6 border-t border-[#575F78] scrollbar-hide">{[["Total min", training.total], ["Workouts", training.workouts], ["Avg. min/week", training.averageMinutesPerWeek]].map(([label, value]) => <div key={label} className="shrink-0 min-w-[80px]"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-black text-foreground">{Number(value).toLocaleString()}</p></div>)}</div></div>;
  return <div data-testid="group-stats" className="bg-card/40 rounded-b-2xl px-4 pt-[20px] animate-slide-up"><div data-horizontal-scroll className="flex gap-6 overflow-x-auto py-4 border-t border-[#575F78] pt-[24px] pb-[24px] scrollbar-hide"><GroupStat icon={<MuscleIcon className="w-5 h-5 text-[#d291df]" fill="currentColor" />} label="Total PU" value={fmt(training.total)} /><GroupStat icon={<span className="text-xl font-bold text-[#0ABAB5]">Ø</span>} label="Avg. PU/day" value={fmt(training.averagePerDay)} /><GroupStat icon={<TrendingUp className="w-5 h-5 text-[#7036FF]" />} label="Avg. prog." value={Math.round(training.averageProgress)} unit="%" /><GroupStat icon={<MultiColorTargetIcon size={20} />} label="On track" value={training.onTrack} unit={`/ ${training.memberCount}`} /></div></div>;
};
type PreviewWeekDay = { date: Date; count: number; isToday: boolean; isBeforeYearStart: boolean };
const WeekDayDetails = ({ days, unit }: { days: PreviewWeekDay[]; unit?: string }) => <div data-testid="preview-week-details">{days.map((day, index) => <div key={format(day.date, "yyyy-MM-dd")}><div className={`flex items-center justify-between py-2 px-3 rounded-lg ${day.isBeforeYearStart ? "opacity-40" : ""}`}><div className="flex items-center gap-2"><span className={`text-sm font-medium w-9 text-left ${day.isToday ? "text-primary" : "text-muted-foreground"}`}>{format(day.date, "EEE")}</span><span className="text-sm text-muted-foreground w-5 text-left">{format(day.date, "d")}</span><span className="text-sm text-muted-foreground w-8 text-left">{format(day.date, "MMM")}</span>{day.isToday && <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full font-medium -ml-1">Today</span>}</div><span className={`font-bold ${day.isBeforeYearStart || day.count === 0 ? "text-muted-foreground" : "text-foreground"}`}>{day.isBeforeYearStart || day.count === 0 ? "—" : `${fmt(day.count)}${unit ? ` ${unit}` : ""}`}</span></div>{index < days.length - 1 && <div className="h-px mx-3" style={{ backgroundColor: "var(--divider)" }} />}</div>)}</div>;
const DisciplineIcon = ({ mode }: { mode: GroupMode }) => mode === "pushups" ? <MuscleIcon className="h-5 w-5" fill="currentColor" /> : mode === "combined" ? <Layers className="h-5 w-5" /> : <span className="h-5 w-5" style={{ backgroundColor: "currentColor", mask: `url(${kettleBellAsset.url}) center / contain no-repeat`, WebkitMask: `url(${kettleBellAsset.url}) center / contain no-repeat` }} />;
const Disciplines = ({ mode, modes, onChange }: { mode: GroupMode; modes: GroupMode[]; onChange: (mode: GroupMode) => void }) => <div role="group" aria-label="Preview discipline" className="hierarchy-disciplines flex flex-wrap items-center justify-start gap-2 py-1">{modes.map(m => <button key={m} type="button" aria-pressed={mode === m} aria-label={groupModeLabel(m)} onClick={() => onChange(m)} className={`h-11 shrink-0 flex items-center justify-center gap-2 rounded-full border px-3 ${mode === m ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}><DisciplineIcon mode={m} /><span className="text-[11px] leading-[14px] whitespace-nowrap">{groupModeLabel(m)}</span></button>)}</div>;

/** Mounted only inside the guarded Admin page; all previews use read-only callbacks. */
export default function HierarchyPreview() {
  const { isAdmin, loading } = useIsAdmin();
  if (loading) return <p role="status">Checking admin access…</p>;
  if (!isAdmin) return null;
  return <Tabs defaultValue="you" className="min-w-0">
    <TabsList className="w-full"><TabsTrigger value="you" className="flex-1">You Push preview</TabsTrigger><TabsTrigger value="we" className="flex-1">We Push preview</TabsTrigger></TabsList>
    <p className="text-xs text-muted-foreground py-3">Real data · read-only · no workouts or goals can be changed</p>
    <TabsContent value="you"><Preview kind="you" /></TabsContent><TabsContent value="we"><Preview kind="we" /></TabsContent>
  </Tabs>;
}

const nextPreviewMode = (mode: GroupMode, dx: number, dy: number): GroupMode => {
  const next = nextGroupMode(mode, dx, dy);
  return next === "combined" ? (dx < 0 ? "kettlebell" : "pushups") : next;
};

function Preview({ kind }: { kind: "you" | "we" }) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const year = useCalendarYear(), today = challengeToday(), key = format(today, "yyyy-MM-dd");
  const flag = useKettlebellFlag(), { access } = flag, full = access === "full";
  const profilesQuery = useGroupProfiles(), entriesQuery = useGroupEntries(), kbQuery = useGroupKettlebell(full), progressQuery = useGroupUserProgress();
  const personal = usePushUpData(), personalKb = useKettlebellData(full && kind === "you");
  const profiles = profilesQuery.data ?? [], entries = entriesQuery.data ?? [], kbEntries = kbQuery.data ?? [];
  const [chosenMode, setMode] = useState<GroupMode>("pushups");
  const selectedMode = full || (kind === "you" && access === "teaser") ? chosenMode : "pushups";
  const mode = kind === "we" && selectedMode === "combined" ? "pushups" : selectedMode;
  const [period, setPeriod] = useState<GroupPeriod>("weekly");
  const [activeGame, setActiveGame] = useState<"select" | "brickbreaker" | "spaceshooter" | null>(null);
  const [selectedDate, setSelectedDate] = useState(today);
  const selectedKey = format(selectedDate, "yyyy-MM-dd");
  const [weekOffset, setWeekOffset] = useState(0);
  const [weekOpen, setWeekOpen] = useState(false);
  const [groupTodayOpen, setGroupTodayOpen] = useState(false);
  const training = useMemo(() => groupTraining(profiles, entries, kbEntries, mode, today, year), [profiles, entries, kbEntries, mode, key, year]);
  const ranks = rankTraining(profiles, entries, kbEntries, mode, period, today, year);
  const users: UserProgress[] = ranks.map(row => {
    const stored = progressQuery.data?.find(p => p.user_id === row.profile.id);
    return { user_id: row.profile.id, display_name: row.profile.display_name, avatar_url: row.profile.avatar_url,
      total_pushups: row.total, yearly_goal: row.yearlyTarget, progress_percent: row.percent, days_logged: row.days,
      streak: row.streak, avg_pushups: row.average, unit: mode === "kettlebell" ? "min" : "PU",
      split_line: mode === "combined" ? `${fmt(row.pushups)} PU · ${fmt(row.minutes)} min` : undefined,
      has_kettlebell: row.minutes > 0, hide_pushup_stats: mode === "kettlebell",
      workouts_line: mode === "kettlebell" ? workoutLabel(row.workouts) : undefined,
      goal_badge: mode === "kettlebell" ? `${Math.round(row.percent)}%` : undefined,
      player_progress: { ...stored, user_id: row.profile.id, display_name: row.profile.display_name, avatar_url: row.profile.avatar_url, total_pushups: stored?.total_pushups ?? row.pushups, yearly_goal: row.profile.yearly_goal, progress_percent: stored?.progress_percent ?? 0, days_logged: stored?.days_logged ?? row.pushupDays, streak: row.streak, avg_pushups: row.pushupDays ? row.pushups / row.pushupDays : 0 },
    };
  });
  const members = todayMembers(profiles, training.entries, key);
  const pushed = new Set(entries.filter(e => e.date === key && e.count > 0).map(e => e.user_id));
  const dayTotal = members.reduce((s, m) => s + m.total, 0);
  const weekDate = addDays(today, weekOffset * 7), weekStart = startOfWeek(weekDate, { weekStartsOn: 1 }), weekEnd = endOfWeek(weekDate, { weekStartsOn: 1 });
  const isKb = mode === "kettlebell";
  const selfKbEntries = Object.entries(personalKb.entries).map(([date, minutes]) => ({ date, minutes }));
  const own = profiles.find(p => p.id === user?.id);
  const kbPlan = kbTargets(personalKb.settings.level, personalKb.settings.workouts);
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd }).map(date => {
    const dateKey = format(date, "yyyy-MM-dd"), before = date < yearStartDate(year) || date.getFullYear() !== year;
    return { date, count: before ? 0 : kind === "we" ? training.entries.filter(e => e.date === dateKey).reduce((s, e) => s + e.count, 0) : isKb ? personalKb.entries[dateKey] ?? 0 : personal.getEntryForDate(date), isToday: dateKey === key, isBeforeYearStart: before };
  });
  const weekTotal = weekDays.reduce((s, d) => s + d.count, 0), weekCount = weekDays.filter(d => !d.isBeforeYearStart).length;
  const weeklyTarget = kind === "we" ? groupWeeklyTarget(training, weekCount) : isKb ? kbPlan.weekly : weekCount * 82;
  const weekWorkouts = countWorkouts(kind === "we" ? kbEntries : selfKbEntries, format(weekStart, "yyyy-MM-dd") < yearStartIso(year) ? yearStartIso(year) : format(weekStart, "yyyy-MM-dd"), format(weekEnd, "yyyy-MM-dd") > yearEndIso(year) ? yearEndIso(year) : format(weekEnd, "yyyy-MM-dd"));
  const workoutTarget = kind === "we" ? training.weeklyKbWorkoutsTarget : personalKb.settings.workouts;
  const selfSelected = isKb ? personalKb.entries[selectedKey] ?? 0 : personal.getEntryForDate(selectedDate);
  const selfTarget = isKb ? kbPlan.daily : personal.dailyTarget;
  const total = kind === "we" ? training.total : isKb ? selfKbEntries.filter(e => e.date >= yearStartIso(year) && e.date <= yearEndIso(year)).reduce((s, e) => s + e.minutes, 0) : personal.getTotalPushUps();
  const goal = kind === "we" ? training.yearlyTarget : isKb ? kbPlan.yearly : own?.yearly_goal ?? personal.yearlyGoal;
  const dayOfYear = differenceInCalendarDays(today, yearStartDate(year)) + 1;
  const yearLength = differenceInCalendarDays(new Date(year + 1, 0, 1), yearStartDate(year));
  const completedWorkouts = kind === "we" ? training.workouts : countWorkouts(selfKbEntries, yearStartIso(year), yearEndIso(year));
  const goalWorkouts = kind === "we" ? training.weeklyKbWorkoutsTarget * 50 : personalKb.settings.workouts * 50;
  const lastWorkout = lastWorkoutIndicator(personalKb.lastWorkout, today);
  const groupPace = training.averageProgress >= dayOfYear / 365 * 100 ? "Ahead of pace" : "Behind pace";
  const personalKbPace = workoutPaceStatus(completedWorkouts, goalWorkouts, personalKb.settings.workouts, dayOfYear);
  const personalKbDate = projectWorkoutGoalDate(completedWorkouts, goalWorkouts, personalKb.settings.workouts, today);
  const ownAverage = dayOfYear ? total / dayOfYear : 0;
  const personalCompletion = personal.getGoalCompletionDate();
  const personalTotal = personal.getTotalPushUps(), personalGoal = personal.yearlyGoal;
  const personalAverage = dayOfYear ? personalTotal / dayOfYear : 0, avgDaily = Math.round(personalAverage);
  const avgProgress = personal.dailyTarget > 0 ? Math.round(avgDaily / personal.dailyTarget * 100) : 0;
  const personalEntryDates = personal.getDaysWithEntries();
  const firstEntryTime = personalEntryDates.length ? Math.min(...personalEntryDates.map(d => new Date(d).getTime())) : today.getTime();
  const activeDays = Math.max(1, differenceInCalendarDays(today, new Date(firstEntryTime)) + 1);
  const activeAverage = personalTotal / activeDays, remaining = Math.max(0, personalGoal - personalTotal);
  const projectedDate = activeAverage > 0 ? new Date(today.getTime() + remaining / activeAverage * 24 * 60 * 60 * 1000) : null;
  const projectedDays = projectedDate ? Math.max(0, differenceInCalendarDays(projectedDate, today)) : 0;
  const projectedDateLabel = projectedDate && projectedDays <= 3650 ? format(projectedDate, projectedDate.getFullYear() === year ? "d. MMM" : "d. MMM yy") : "—";
  const targetDiff = personalTotal - Math.round(activeDays * personal.dailyTarget);
  const targetLabel = targetDiff === 0 ? "On Tgt" : targetDiff > 0 ? "Above Tgt" : "Below Tgt";
  const exactTargetDiff = `${targetDiff >= 0 ? "+" : "−"}${Math.abs(targetDiff).toLocaleString()}`;
  const paceLine = kind === "we" ? `${groupPace} · average progress ${Math.round(training.averageProgress)}%` : isKb ? `${personalKbPace ? `${personalKbPace.status === "on" ? "On pace" : personalKbPace.status === "ahead" ? "Ahead of pace" : "Behind pace"} · ` : ""}${personalKbDate ? `Workout goal on ${format(personalKbDate, "MMM d")}` : "Start training to see your workout goal date"}` : total >= goal && personalCompletion ? `Goal reached ${format(personalCompletion, "MMM d")}` : ownAverage > 0 ? `Average ${fmt(Math.round(ownAverage))} PU / day · goal on ${format(addDays(today, Math.max(0, (goal - total) / ownAverage)), "MMM d")}` : "Start logging to see your projected completion date";
  const loading = flag.isLoading || profilesQuery.isLoading || entriesQuery.isLoading || progressQuery.isLoading || (full && kbQuery.isLoading) || (kind === "you" && (!personal.isLoaded || personalKb.isLoading));
  const error = flag.isError || profilesQuery.isError || entriesQuery.isError || progressQuery.isError || (full && kbQuery.isError) || (kind === "you" && (personal.isError || personalKb.isError));

  const memberRows = (all: boolean) => <div className="space-y-5">{(all ? members : members.slice(0, 4)).map(({ profile, total }) => {
    const pu = entries.filter(e => e.user_id === profile.id && e.date === key).reduce((s, e) => s + e.count, 0), min = kbEntries.filter(e => e.user_id === profile.id && e.date === key).reduce((s, e) => s + e.minutes, 0);
    const target = training.dayMemberTargets.get(profile.id) ?? 0;
    const segments = buildSegments(mode === "combined" ? { pushups: pu, kettlebell: min } : mode === "pushups" ? { pushups: pu } : { kettlebell: min }, DEFAULT_MINUTE_FACTOR);
    return <div key={profile.id} className="flex items-center gap-3 min-w-0"><span className="w-16 text-xs break-words shrink-0">{profile.display_name || "Member"}</span><div className="flex flex-1 min-w-0 pl-5"><GroupHorizontalTierBar segments={segments} pct={target > 0 ? total / target * 100 : 0} label={fmt(total)} tooltip={mode === "combined" ? segmentTooltip(segments, DEFAULT_MINUTE_FACTOR) : `${fmt(total)} ${isKb ? "min" : "PU"}`} /></div><strong className="text-sm w-10 text-right shrink-0">{fmt(total)}</strong></div>;
  })}</div>;

  return <div data-testid={`hierarchy-${kind}`} className="hierarchy-preview max-w-lg mx-auto min-w-0">
    <div className="absolute inset-x-0 top-0 h-96 opacity-80 blur-3xl pointer-events-none animated-aurora rounded-3xl" style={{ maskImage: "linear-gradient(to bottom, black, transparent)", WebkitMaskImage: "linear-gradient(to bottom, black, transparent)" }} />
    <div className="relative p-3 space-y-5">
      <header className="space-y-3">
        <div className="relative flex min-h-[52px] items-start justify-between gap-2"><div className="flex items-center gap-2 pt-3 text-sm"><Users className="w-5 h-5 text-primary" /><span>{profiles.some(p => p.is_test) ? "Demo members" : "Real members"}</span></div><div className="absolute right-0 top-0 z-20"><HeaderActionMenu userId={user?.id ?? null} allEntries={entries} onOpenGames={kind === "you" ? () => setActiveGame("select") : undefined} /></div></div>
        <p className="hierarchy-heading text-sm text-muted-foreground">{kind === "we" ? `${profiles.length} members · ${pushed.size} pushed today` : format(today, "EEE · d MMM")}</p>
        <h2 className="hierarchy-heading hierarchy-title">{kind === "we" ? "Leaderboard" : <>Day {dayOfYear}<span className="text-muted-foreground"> / {yearLength}</span></>}</h2>
      </header>
      {loading ? <p role="status">Loading real data…</p> : error ? <div role="alert" className="space-y-3"><p>Could not load real data. No totals are shown.</p><Button variant="outline" onClick={() => { profilesQuery.refetch(); entriesQuery.refetch(); kbQuery.refetch(); progressQuery.refetch(); queryClient.refetchQueries({ queryKey: ["push-up-data"] }); queryClient.refetchQueries({ queryKey: ["kettlebell-data"] }); }}>Try again</Button></div> : <>
        <Disciplines mode={mode} modes={full || (kind === "you" && access === "teaser") ? ["pushups", "kettlebell"] : ["pushups"]} onChange={setMode} />
        {kind === "you" && mode === "kettlebell" && !full ? <Card label="Kettlebell teaser"><Heading>Kettlebell</Heading><p className="text-muted-foreground text-sm">Kettlebell training starts January 1.</p></Card> : <>
        {kind === "we" ? <>
          <div className="flex justify-center"><div role="group" aria-label="Leaderboard period" className="flex rounded-full bg-[var(--surface-chip)] p-1">{([["weekly", "Week"], ["monthly", "Month"], ["alltime", "Year"]] as const).map(([p, label]) => <button key={p} aria-pressed={period === p} onClick={() => setPeriod(p)} className={`rounded-full px-2 py-1 text-xs ${period === p ? "bg-primary/15 text-primary" : "text-muted-foreground"}`}>{label}</button>)}</div></div>
          <div data-testid="preview-leaderboard" className="hierarchy-leaderboard"><div data-testid="preview-podium" className="hierarchy-podium" onTouchStart={e => { e.currentTarget.dataset.x = String(e.touches[0].clientX); e.currentTarget.dataset.y = String(e.touches[0].clientY); }} onTouchEnd={e => setMode(nextPreviewMode(mode, e.changedTouches[0].clientX - Number(e.currentTarget.dataset.x), e.changedTouches[0].clientY - Number(e.currentTarget.dataset.y)))}>{users.length ? <LeaderboardPodium key={mode} users={users} /> : <p className="text-sm text-muted-foreground py-6 text-center">No activity in this period yet.</p>}</div><GroupStats training={training} /></div>
          {!isKb && <Collapsible open={groupTodayOpen} onOpenChange={setGroupTodayOpen}><Card label="Group today"><CollapsibleTrigger asChild><button type="button" className="flex w-full items-center justify-between gap-2 text-left"><Heading>Today</Heading><span className="flex items-center gap-2"><Total value={dayTotal} target={training.dayTarget} />{groupTodayOpen ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}</span></button></CollapsibleTrigger><Track value={dayTotal} target={training.dayTarget} />{!groupTodayOpen && memberRows(false)}<CollapsibleContent data-testid="preview-group-today-details" className="space-y-4">{memberRows(true)}<p className="text-xs text-muted-foreground text-center">Based on {training.memberCount} active {training.memberCount === 1 ? "member" : "members"} (last 30 days)</p></CollapsibleContent><div className="flex justify-end"><button type="button" className="text-xs text-primary" onClick={() => setGroupTodayOpen(open => !open)}>{groupTodayOpen ? "Show less" : `All ${profiles.length} ›`}</button></div></Card></Collapsible>}
        </> : <>
          <Card label="Personal today"><div className="flex items-center justify-between gap-2"><Heading>Today</Heading><p className="text-xs text-muted-foreground bg-[var(--surface-chip)] rounded-full px-3 py-1">{isKb ? `Last workout ${lastWorkout.value} min · ${lastWorkout.dateLabel}` : <>Yesterday <strong className="text-foreground">{fmt(personal.getEntryForDate(subDays(selectedDate, 1)))}</strong></>}</p></div>
            <div className="text-center hierarchy-number"><strong className="text-6xl">{fmt(selfSelected)}</strong><span className="text-2xl text-muted-foreground"> / {fmt(selfTarget)}{isKb ? " min" : ""}</span></div>
            <div className="relative flex items-center justify-center mt-[20px]" data-testid="preview-workout-controls">
              <button
                type="button" onClick={readOnlyAction}
                disabled
                aria-label="Read-only decrease"
                className="absolute left-1/2 -translate-x-[calc(69px+1rem+22px+30px)] w-11 h-11 rounded-full flex items-center justify-center text-foreground transition-all duration-150 ease-out active:translate-y-[1px] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed overflow-hidden"
                style={{
                  background:
                    'var(--glass-btn-bg, radial-gradient(circle at 50% 55%, rgba(42,47,58,0.55) 0%, rgba(31,36,46,0.45) 60%, rgba(22,26,34,0.35) 100%))',
                  backdropFilter: 'blur(6px) saturate(1.2)',
                  WebkitBackdropFilter: 'blur(6px) saturate(1.2)',
                  boxShadow: [
                    'var(--glass-btn-inset, inset 0 2px 4px rgba(0,0,0,0.55))',
                    'inset 0 -1px 2px rgba(255,255,255,0.07)',
                    'var(--glass-btn-border, inset 0 0 0 1px rgba(255,255,255,0.06))',
                    'var(--glass-btn-shadow-1, 0 2px 6px rgba(0,0,0,0.3))',
                    'var(--glass-btn-shadow-2, 0 6px 14px rgba(0,0,0,0.25))',
                  ].join(', '),
                }}
              >
                <span
                  className="pointer-events-none absolute inset-x-[18%] top-[10%] h-[8%] rounded-full opacity-30"
                  style={{
                    background: 'linear-gradient(to bottom, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 100%)',
                    filter: 'blur(3px)',
                  }}
                />
                <Minus className="lucide lucide-minus w-5 h-5 relative text-slate-100" />
              </button>
              <button type="button" onClick={readOnlyAction} aria-label="Read-only workout control" aria-disabled="true" className="pointer-events-none">
                <ProgressRing progress={selfTarget ? selfSelected / selfTarget * 100 : 0} size={138} strokeWidth={7} enableGame={false} enableAnimation={false} enableOuterGlow topBadge={isKb ? undefined : selfSelected} label="Push it" />
              </button>
            </div>
            <p className="text-center text-xs text-muted-foreground">Read-only preview · log workouts in Profile</p>
            {!isKb && <div data-horizontal-scroll role="group" aria-label="Today key figures" className="hierarchy-kpis scrollbar-hide flex gap-4 pt-4 mt-2 border-t border-b border-[var(--surface-border)] mb-2 overflow-x-auto pb-[20px] mx-[10px]">
              <Kpi label="Most PU" value={personal.getMaxSingleDay()} icon={<MuscleIcon className="w-5 h-5 text-[#d291df]" fill="currentColor" />} />
              <Kpi label="Avg. daily" value={avgDaily} icon={<span aria-hidden="true" className="text-xl font-bold text-primary">Ø</span>} />
              <Kpi label={`${Math.round(personalGoal / 1000)}k on`} value={projectedDateLabel} icon={<MultiColorTargetIcon className="w-5 h-5 shrink-0" />} />
              <Kpi label={targetLabel} value={formatTargetDiff(targetDiff)} title={exactTargetDiff} icon={<TargetDiffIcon diff={targetDiff} />} />
              <Kpi label="Streak" value={personal.getCurrentStreak()} icon={<Flame className="w-5 h-5 text-[#FF2C2C]" fill="currentColor" />} />
              <Kpi label="Avg. prog." value={avgProgress} unit="%" icon={<TrendingUp className="w-5 h-5 text-[#5C33FF]" />} />
            </div>}
          </Card>
          <div className="hierarchy-calendar" data-testid="preview-calendar">
            <ProductionCalendar
              selectedDate={selectedDate}
              onSelectedDateChange={setSelectedDate}
              isLoaded={isKb ? !personalKb.isLoading : personal.isLoaded}
              getEntryForDate={date => isKb ? personalKb.entries[format(date, "yyyy-MM-dd")] ?? 0 : personal.getEntryForDate(date)}
              getDailyProgress={date => isKb ? kbPlan.daily ? (personalKb.entries[format(date, "yyyy-MM-dd")] ?? 0) / kbPlan.daily * 100 : 0 : personal.getDailyProgress(date)}
              headingClassName="hierarchy-heading hierarchy-card-heading"
            />
          </div>
          <div className="space-y-2"><div className="flex items-center gap-2"><div className="flex -space-x-2">{profiles.filter(p => pushed.has(p.id)).slice(0, 3).map(p => { const avatar = getAvatarById(p.avatar_url); return <span key={p.id} className="w-7 h-7 rounded-full bg-secondary border border-border overflow-hidden flex items-center justify-center text-xs">{avatar ? <img src={avatar.src} alt={p.display_name ?? "Member"} /> : (p.display_name ?? "M").charAt(0)}</span>; })}</div><p className="text-xs text-muted-foreground"><strong className="text-foreground">{pushed.size} of {profiles.length}</strong> already pushed today</p></div><Track value={pushed.size} target={profiles.length} /></div>
        </>}
        <Collapsible open={weekOpen} onOpenChange={setWeekOpen}><Card label="This week"><CollapsibleTrigger asChild><button type="button" className="flex w-full items-center justify-between gap-2 text-left"><Heading>This week</Heading><span className="flex items-center gap-2"><Total value={isKb ? weekWorkouts : weekTotal} target={isKb ? workoutTarget : weeklyTarget} />{weekOpen ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}</span></button></CollapsibleTrigger>{isKb && <p className="text-xs text-muted-foreground">{workoutLabel(weekWorkouts)} · {fmt(weekTotal)} min</p>}{(kind === "we" && mode !== "pushups") || (kind === "you" && isKb) ? <GroupWeeklyBars days={weekDays} dailyTarget={kind === "we" ? training.dayTarget : kbPlan.daily} training={kind === "we" ? training : groupTraining(own ? [own] : [], [], selfKbEntries.map(e => ({ ...e, user_id: user?.id ?? "self" })), "kettlebell", today, year)} /> : <WeeklyBarChart days={weekDays} dailyTarget={kind === "we" ? training.dayTarget || 82 : isKb ? kbPlan.daily : 82} />}<CollapsibleContent className="space-y-4"><WeekDayDetails days={weekDays} unit={isKb ? "min" : undefined} />{kind === "we" && <p className="text-xs text-muted-foreground text-center">Based on {training.memberCount} active {training.memberCount === 1 ? "member" : "members"} (last 30 days)</p>}</CollapsibleContent><div className="flex items-center justify-between text-xs text-muted-foreground"><button aria-label="Previous preview week" disabled={weekStart <= yearStartDate(year)} onClick={() => setWeekOffset(n => n - 1)}>‹ Previous</button><span>{format(weekStart, "MMM d")} – {format(weekEnd, "MMM d")}</span><button aria-label="Next preview week" disabled={weekOffset === 0} onClick={() => setWeekOffset(n => n + 1)}>Next ›</button></div></Card></Collapsible>
        <Card label="Year goal"><Heading>{kind === "we" ? "Group goal " : ""}{year}</Heading><div className="hierarchy-number"><strong data-testid="preview-year-total" data-total={total} data-goal={goal} className="text-4xl text-primary"><AnimatedValue value={isKb && kind === "you" ? completedWorkouts : total} /></strong><span className="text-xl text-muted-foreground"> / {fmt(isKb && kind === "you" ? goalWorkouts : goal)}</span></div>{isKb && kind === "you" && <p className="text-xs text-muted-foreground">{workoutLabel(completedWorkouts)} · {fmt(total)} min</p>}<Track value={isKb && kind === "you" ? completedWorkouts : total} target={isKb && kind === "you" ? goalWorkouts : goal} /><p className="text-xs text-muted-foreground">{goal > 0 ? paceLine : isKb ? "No kettlebell goals yet" : "No active group target yet"}</p></Card>
      </>}
      </>}
    </div>
    {activeGame === "select" && <MiniGameSelectorLayer isOpen onClose={() => setActiveGame(null)} onSelectBrickBreaker={() => setActiveGame("brickbreaker")} onSelectSpaceShooter={() => setActiveGame("spaceshooter")} />}{activeGame === "brickbreaker" && <BrickBreakerGame isOpen onClose={() => setActiveGame(null)} />}{activeGame === "spaceshooter" && createPortal(<div className="fixed inset-0 z-[9999]"><SpaceShooterGame onBack={() => setActiveGame(null)} /></div>, document.body)}
  </div>;
}
