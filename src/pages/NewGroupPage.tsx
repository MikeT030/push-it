import { activeMembersToday, nextVisibleDiscipline } from "@/lib/pageLayout";
import { LayoutGroupStats } from "@/components/layout/LayoutGroupStats";
import LeaderboardListView from "@/components/LeaderboardListView";
import { useState, useMemo, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, differenceInDays } from "date-fns";
import { Users, Trophy, Flame, TrendingUp, Info, List, Layers } from "lucide-react";
import defaultAvatarList from "@/assets/default-avatar-list.svg";

import { MuscleIcon } from "@/components/BottomNav";
import LeaderboardPodium, { type UserProgress } from "@/components/LeaderboardPodium";
import { getAvatarById } from "@/data/avatars";
import WeeklyGroupOverview from "@/components/WeeklyGroupOverview";
import DailyGroupOverview from "@/components/DailyGroupOverview";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useGroupEntries, useGroupProfiles, useGroupUserProgress, useGroupKettlebell } from "@/hooks/useGroupData";
import { useCalendarYear } from "@/hooks/useCalendarYear";
import { challengeToday, yearStartDate } from "@/lib/challengeYear";
import MultiColorTargetIcon from "@/components/MultiColorTargetIcon";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import GroupLineChartGoalCard from "@/components/GroupLineChartGoalCard";
import GroupMountainGoalCard from "@/components/GroupMountainGoalCard";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import PlayerCard from "@/components/PlayerCard";
import { useAuth } from "@/contexts/AuthContext";
import DemoBanner from "@/components/DemoBanner";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";
import { useKettlebellFlag } from "@/hooks/useKettlebellFlag";
import { GROUP_MODES, groupModeLabel, groupTraining, rankTraining, nextGroupMode, type GroupMode } from "@/lib/wePush";
import HeaderActionMenu from "@/components/HeaderActionMenu";



type LeaderboardPeriod = "weekly" | "monthly" | "alltime";
type LeaderboardView = "podium" | "list";
const NewGroupPage = () => {
  const { user: authUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { access: kettlebellAccess } = useKettlebellFlag();
  const hasDisciplines = kettlebellAccess === "full";
  const requestedMode = searchParams.get("discipline");
  const mode: GroupMode = hasDisciplines ? ["pushups", "kettlebell"].includes(requestedMode) ? requestedMode as GroupMode : "pushups" : "pushups";
  const setMode = (next: GroupMode) => setSearchParams(previous => { const params = new URLSearchParams(previous); params.set("discipline", next); return params; }, { replace: true });
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<LeaderboardPeriod>("weekly");
  const [leaderboardView, setLeaderboardView] = useState<LeaderboardView>("podium");
  
  const year = useCalendarYear();
  const [groupSelectedDate, setGroupSelectedDate] = useState<Date>(() => challengeToday());
  useEffect(() => { setGroupSelectedDate(challengeToday()); }, [year]);

  const progressQuery = useGroupUserProgress();
  const profilesQuery = useGroupProfiles();
  const entriesQuery = useGroupEntries();
  const kettlebellQuery = useGroupKettlebell(hasDisciplines);

  const isLoading =
    progressQuery.isLoading || profilesQuery.isLoading || entriesQuery.isLoading;
  const allEntries = entriesQuery.data || [];

  const users = useMemo<UserProgress[]>(() => {
    const data = progressQuery.data || [];
    const profiles = profilesQuery.data || [];
    const entries = entriesQuery.data || [];

    const avatarMap = new Map(profiles.map((p) => [p.id, p.avatar_url]));

    // Streaks
    const userDates = new Map<string, Set<string>>();
    entries.forEach((e) => {
      if (!userDates.has(e.user_id)) userDates.set(e.user_id, new Set());
      userDates.get(e.user_id)!.add(e.date);
    });
    const streakMap = new Map<string, number>();
    userDates.forEach((dates, userId) => {
      let streak = 0;
      let checkDate = challengeToday();
      const todayStr = format(checkDate, "yyyy-MM-dd");
      if (dates.has(todayStr)) {
        streak++;
        checkDate = subDays(checkDate, 1);
      } else {
        checkDate = subDays(checkDate, 1);
      }
      while (true) {
        const dateStr = format(checkDate, "yyyy-MM-dd");
        if (dates.has(dateStr)) {
          streak++;
          checkDate = subDays(checkDate, 1);
        } else {
          break;
        }
      }
      streakMap.set(userId, streak);
    });

    // Average push-ups per logged day
    const avgMap = new Map<string, number>();
    const userTotals = new Map<string, { total: number; days: Set<string> }>();
    entries.forEach((e) => {
      if (!userTotals.has(e.user_id)) userTotals.set(e.user_id, { total: 0, days: new Set() });
      const ut = userTotals.get(e.user_id)!;
      ut.total += e.count;
      ut.days.add(e.date);
    });
    userTotals.forEach((val, userId) => {
      avgMap.set(userId, val.days.size > 0 ? val.total / val.days.size : 0);
    });

    return data.map((u: any) => ({
      ...u,
      avatar_url: avatarMap.get(u.user_id) || null,
      streak: streakMap.get(u.user_id) || 0,
      avg_pushups: avgMap.get(u.user_id) || 0,
    }));
  }, [progressQuery.data, profilesQuery.data, entriesQuery.data]);

  // Compute period-filtered leaderboard users
  const filteredUsers = useMemo(() => {
    if (leaderboardPeriod === "alltime") {
      return users.filter((u) => u.total_pushups > 0);
    }

    const now = challengeToday();
    let periodStart: Date;
    let periodEnd: Date;

    if (leaderboardPeriod === "weekly") {
      periodStart = startOfWeek(now, { weekStartsOn: 1 });
      periodEnd = endOfWeek(now, { weekStartsOn: 1 });
    } else {
      periodStart = startOfMonth(now);
      periodEnd = endOfMonth(now);
    }

    const startStr = format(periodStart, "yyyy-MM-dd");
    const endStr = format(periodEnd, "yyyy-MM-dd");

    // Sum entries per user within the period
    const periodTotals = new Map<string, {total: number;days: Set<string>;}>();
    allEntries.forEach((e: any) => {
      if (e.date >= startStr && e.date <= endStr) {
        if (!periodTotals.has(e.user_id)) periodTotals.set(e.user_id, { total: 0, days: new Set() });
        const ut = periodTotals.get(e.user_id)!;
        ut.total += e.count;
        ut.days.add(e.date);
      }
    });

    return users.
    map((u) => {
      const pt = periodTotals.get(u.user_id);
      return {
        ...u,
        total_pushups: pt?.total || 0,
        days_logged: pt?.days.size || 0,
        avg_pushups: pt ? pt.total / pt.days.size : 0
      };
    }).
    filter((u) => u.total_pushups > 0).
    sort((a, b) => b.total_pushups - a.total_pushups);
  }, [users, allEntries, leaderboardPeriod]);

  // Active users = logged at least one push-up in the last 30 calendar days
  const activeUserIds = useMemo(() => {
    const cutoff = format(subDays(challengeToday(), 30), "yyyy-MM-dd");
    const ids = new Set<string>();
    allEntries.forEach((e: any) => {
      if (e.date >= cutoff && e.count > 0) ids.add(e.user_id);
    });
    return ids;
  }, [allEntries]);

  const activeUserCount = activeUserIds.size;

  const stats = useMemo(() => {
    const activeUsers = users.filter((u) => activeUserIds.has(u.user_id));
    const totalMembers = activeUsers.length;
    // Current-year totals include all users; original history stays saved.
    const totalPushups = users.reduce((sum, u) => sum + u.total_pushups, 0);
    const avgProgress = totalMembers > 0 ? activeUsers.reduce((sum, u) => sum + u.progress_percent, 0) / totalMembers : 0;
    const today = challengeToday();
    const yearStart = yearStartDate(year);
    const daysElapsed = differenceInDays(today, yearStart) + 1;
    const expectedProgress = daysElapsed / 365 * 100;
    const onTrackCount = activeUsers.filter((u) => u.progress_percent >= expectedProgress).length;
    const avgPuPerDay = daysElapsed > 0 ? Math.round(totalPushups / daysElapsed) : 0;
    return {
      totalMembers,
      totalPushups,
      avgProgress,
      onTrackCount,
      expectedProgress,
      avgPuPerDay
    };
  }, [users, activeUserIds, year]);


  const training = useMemo(() => groupTraining(profilesQuery.data ?? [], allEntries, kettlebellQuery.data ?? [], mode, challengeToday(), year), [profilesQuery.data, entriesQuery.data, kettlebellQuery.data, mode, year]);
  const trainingRows = useMemo(() => rankTraining(profilesQuery.data ?? [], allEntries, kettlebellQuery.data ?? [], mode, leaderboardPeriod, challengeToday(), year), [profilesQuery.data, entriesQuery.data, kettlebellQuery.data, mode, leaderboardPeriod, year]);
  const displayedUsers: UserProgress[] = mode === "pushups" ? filteredUsers : trainingRows.map(row => {
    const pushupUser = users.find(u => u.user_id === row.profile.id);
    return { user_id: row.profile.id, display_name: row.profile.display_name, avatar_url: row.profile.avatar_url,
      total_pushups: row.total, yearly_goal: row.yearlyTarget, progress_percent: row.percent, days_logged: row.days,
      streak: row.streak, avg_pushups: row.average, unit: mode === "kettlebell" ? "min" : "PU",
      split_line: mode === "combined" ? `${row.pushups.toLocaleString()} PU + ${row.minutes.toLocaleString()} min` : undefined,
      has_kettlebell: row.minutes > 0,
      hide_pushup_stats: mode === "kettlebell",
      workouts_line: mode === "kettlebell" ? `${row.workouts} ${row.workouts === 1 ? "workout" : "workouts"}` : undefined,
      goal_badge: mode === "kettlebell" ? `${Math.round(row.percent)}%` : undefined,
      player_progress: { ...pushupUser, user_id: row.profile.id, display_name: row.profile.display_name, avatar_url: row.profile.avatar_url,
        total_pushups: row.pushups, yearly_goal: row.profile.yearly_goal, progress_percent: pushupUser?.progress_percent ?? 0,
        days_logged: row.pushupDays, avg_pushups: row.pushupDays ? row.pushups/row.pushupDays : 0 },
    };
  });
  const inactiveKb = (profilesQuery.data ?? []).filter(p => !!p.display_name && !trainingRows.some(r => r.profile.id === p.id)).map(p => p.display_name);
  const displayedStats = mode === "pushups" ? stats : { ...stats, totalPushups: training.total, avgPuPerDay: training.averagePerDay, avgProgress: training.averageProgress, onTrackCount: training.onTrack, totalMembers: training.memberCount };
  const trainingPending = mode !== "pushups" && (kettlebellQuery.isLoading || profilesQuery.isLoading || entriesQuery.isLoading);
  const trainingError = mode !== "pushups" && (kettlebellQuery.isError || profilesQuery.isError || entriesQuery.isError);
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    e.currentTarget.setAttribute("data-touch-x", String(touch.clientX));
    e.currentTarget.setAttribute("data-touch-y", String(touch.clientY));
    e.currentTarget.setAttribute("data-touch-skip", (e.target as HTMLElement).closest("[data-horizontal-scroll]") ? "1" : "0");
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasDisciplines) return;
    const dx = e.changedTouches[0].clientX - Number(e.currentTarget.getAttribute("data-touch-x"));
    const dy = e.changedTouches[0].clientY - Number(e.currentTarget.getAttribute("data-touch-y"));
    const next = e.currentTarget.getAttribute("data-touch-skip") === "1" ? mode : nextVisibleDiscipline(mode, dx, dy);
    if (next !== mode) setMode(next);
  };
  if (isLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center pb-32">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>;
  }
  return <div className="min-h-screen bg-background pb-[calc(8rem_+_env(safe-area-inset-bottom,0px))] safe-top">
    <div className="new-hierarchy relative max-w-lg mx-auto page-container py-8 space-y-5">
      <DemoBanner />
      <header className="space-y-3">
        <div className="relative min-h-[52px]"><div className="absolute right-0 top-0 z-20"><HeaderActionMenu userId={authUser?.id ?? null} allEntries={allEntries} /></div></div>
        <p className="hierarchy-heading text-sm text-muted-foreground">{profilesQuery.data?.length ?? 0} members · {activeMembersToday(profilesQuery.data ?? [],allEntries,format(challengeToday(), "yyyy-MM-dd")).length} pushed today</p>
        <h1 className="hierarchy-title">Leaderboard</h1>
      </header>
      {hasDisciplines && <div role="group" aria-label="We Push discipline" className="hierarchy-disciplines flex justify-start gap-2">
        {(["pushups", "kettlebell"] as const).map(m => <button type="button" key={m} aria-label={groupModeLabel(m)} aria-pressed={mode===m} tabIndex={mode===m ? 0 : -1} onClick={()=>setMode(m)} onKeyDown={e=>{
          if (!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
          e.preventDefault();
          const modes=["pushups","kettlebell"] as const;
          const index=e.key==="Home" ? 0 : e.key==="End" ? 1 : (modes.indexOf(m)+1)%2;
          setMode(modes[index]);e.currentTarget.parentElement?.querySelectorAll<HTMLElement>("button")[index]?.focus();
        }} className={`h-11 rounded-full border px-3 flex items-center gap-2 ${mode===m ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}>
          {m === "pushups" ? <MuscleIcon className="h-5 w-5" fill="currentColor" /> : <span className="h-5 w-5" style={{ backgroundColor:"currentColor",mask:`url(${kettleBellAsset.url}) center / contain no-repeat`,WebkitMask:`url(${kettleBellAsset.url}) center / contain no-repeat` }} />}
          <span className="text-[11px]">{groupModeLabel(m)}</span>
        </button>)}
      </div>}
      <div className="flex justify-center"><div role="group" aria-label="Leaderboard period" className="flex rounded-full bg-[var(--surface-chip)] p-1">
        {(["weekly", "monthly", "alltime"] as LeaderboardPeriod[]).map(period => <button key={period} aria-pressed={leaderboardPeriod===period} onClick={()=>setLeaderboardPeriod(period)} className={`rounded-full px-2 py-1 text-xs ${leaderboardPeriod===period ? "bg-primary/15 text-primary" : "text-muted-foreground"}`}>{period==="weekly" ? "Week" : period==="monthly" ? "Month" : "Year"}</button>)}
      </div></div>
      {trainingPending ? <p role="status">Loading group training…</p> : trainingError || profilesQuery.isError || entriesQuery.isError || progressQuery.isError ? <div role="alert"><p>Group training could not be loaded.</p><Button onClick={()=>{kettlebellQuery.refetch(); profilesQuery.refetch(); entriesQuery.refetch(); progressQuery.refetch();}}>Retry group training</Button></div> : <>
        <div className="hierarchy-leaderboard" data-testid="new-leaderboard">
          <div className="hierarchy-podium" data-testid="wepush-swipe" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} style={{touchAction:"pan-y"}}>
            {displayedUsers.length ? <LeaderboardPodium key={mode} users={displayedUsers} /> : <p className="text-sm text-muted-foreground py-6 text-center">No data for this period yet.</p>}
            {mode==="kettlebell" && inactiveKb.length>0 && <p className="text-xs text-muted-foreground text-center py-3">Not training kettlebell yet: {inactiveKb.join(", ")}</p>}
          </div>
          <LayoutGroupStats stats={displayedStats} training={training} />
        </div>
        {mode!=="kettlebell" && <DailyGroupOverview hierarchy selectedDate={groupSelectedDate} onSelectedDateChange={setGroupSelectedDate} />}
        <WeeklyGroupOverview hierarchy training={mode==="pushups" ? undefined : training} selectedDate={groupSelectedDate} onSelectedDateChange={setGroupSelectedDate} />
        <GroupMountainGoalCard hierarchy totalPushUps={displayedStats.totalPushups} groupGoal={mode==="pushups" ? activeUserCount*82*365 : training.yearlyTarget} progressPercent={displayedStats.avgProgress} allEntries={mode==="pushups" ? allEntries : training.entries} year={year} memberCount={mode==="pushups" ? activeUserCount : training.memberCount} unit={mode==="kettlebell" ? "min" : "PU"} compact={mode!=="pushups"} workouts={mode==="kettlebell" ? training.workouts : undefined} />
      </>}
    </div>
  </div>;
};
export default NewGroupPage;
