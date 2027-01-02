import { PreviewTrack } from "@/components/admin/hierarchy/PreviewMotion";
import { challengeDayLabel } from "@/lib/pageLayout";
import { useCalendarYear } from "@/hooks/useCalendarYear";
import { challengeToday, yearStartDate } from "@/lib/challengeYear";
import { differenceInCalendarDays } from "date-fns";
import GroupActivity from "@/components/layout/GroupActivity";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { format, startOfYear, endOfYear, differenceInDays, eachDayOfInterval, subDays } from "date-fns";
import { TrendingUp, Flame, Calendar, ChevronDown, ChevronRight, Wrench } from "lucide-react";

import rocketAsset from "@/assets/rocket.svg.asset.json";
import megaphoneAsset from "@/assets/megaphone.svg.asset.json";
import { Button } from "@/components/ui/button";
import { usePushUpData } from "@/hooks/usePushUpData";
import ProgressRing from "@/components/ProgressRing";
import MultiColorTargetIcon from "@/components/MultiColorTargetIcon";
import WeeklyOverview from "@/components/WeeklyOverview";
import DailySection from "@/components/DailySection";
import InsightsCard from "@/components/InsightsCard";
import { useGroupEntries } from "@/hooks/useGroupData";
import { useAuth } from "@/contexts/AuthContext";
import { useGame } from "@/contexts/GameContext";
import DemoBanner from "@/components/DemoBanner";
import BrickBreakerGame from "@/components/BrickBreakerGame";
import SpaceShooterGame from "@/components/SpaceShooterGame";
import MiniGameSelectorLayer from "@/components/MiniGameSelectorLayer";
import DisciplineTabs from "@/components/kettlebell/DisciplineTabs";
import KettlebellTab from "@/components/kettlebell/KettlebellTab";
import { useKettlebellFlag } from "@/hooks/useKettlebellFlag";
import HeaderActionMenu from "@/components/HeaderActionMenu";

const NewTotalPage = () => {
  const challenge = useCalendarYear();
  const day = challengeToday();
  const [activeGame, setActiveGame] = useState<"select" | "brickbreaker" | "spaceshooter" | null>(null);
  const {
    getTotalPushUps,
    getYearProgress,
    getEntryForDate,
    getGoalCompletionDate,
    getDaysWithEntries,
    yearlyGoal,
    setYearlyGoal,
    dailyTarget,
    isLoaded
  } = usePushUpData();

  const { user: authUser } = useAuth();
  const { isGameActive } = useGame();
  const kb = useKettlebellFlag();
  const groupEntriesQuery = useGroupEntries();
  const allEntries = groupEntriesQuery.data || [];

  const BASE_GOAL = 30000;
  const [showGoalAdjust, setShowGoalAdjust] = useState(false);
  const goalBoost = Math.max(0, Math.round((yearlyGoal - BASE_GOAL) / 1000));

  const totalPushUps = isLoaded ? getTotalPushUps() : 0;
  const yearProgress = isLoaded ? getYearProgress() : 0;
  const remaining = Math.max(0, yearlyGoal - totalPushUps);


  const stats = useMemo(() => {
    if (!isLoaded) {
      return {
        daysElapsed: 0,
        daysRemaining: 365,
        streak: 0,
        weeklyAvg: 0,
        allTimeAvg: 0,
        paceStatus: "on" as "on" | "ahead" | "behind",
        paceDiff: 0,
        requiredDaily: 0,
        expectedByNow: 0
      };
    }
    const today = new Date();
    const yearStart = startOfYear(today);
    const daysElapsed = differenceInDays(today, yearStart) + 1;
    const daysRemaining = 365 - daysElapsed;

    let streak = 0;
    let checkDate = today;
    // If today has an entry, count it; otherwise skip (day isn't over yet)
    if (getEntryForDate(checkDate) > 0) {
      streak++;
      checkDate = subDays(checkDate, 1);
    } else {
      checkDate = subDays(checkDate, 1);
    }
    while (true) {
      const count = getEntryForDate(checkDate);
      if (count > 0) {
        streak++;
        checkDate = subDays(checkDate, 1);
      } else {
        break;
      }
    }

    const last7Days = eachDayOfInterval({
      start: subDays(today, 6),
      end: today
    });
    const last7Total = last7Days.reduce((sum, day) => sum + getEntryForDate(day), 0);
    const weeklyAvg = Math.round(last7Total / 7);
    const allTimeAvg = daysElapsed > 0 ? totalPushUps / daysElapsed : 0;
    const entryDates = getDaysWithEntries();
    const firstEntryTime = entryDates.length
      ? Math.min(...entryDates.map((d) => new Date(d).getTime()))
      : today.getTime();
    const startDate = new Date(firstEntryTime);
    const windowTotal = differenceInDays(endOfYear(today), startDate) + 1;
    const windowDay = Math.min(windowTotal, Math.max(1, differenceInDays(today, startDate) + 1));
    const activeDays = Math.max(1, differenceInDays(today, startDate) + 1);
    const expectedByNow = Math.round(activeDays * dailyTarget);
    const paceStatus = totalPushUps === expectedByNow ? "on" : totalPushUps > expectedByNow ? "ahead" : "behind";
    const paceDiff = Math.abs(totalPushUps - expectedByNow);
    const requiredDaily = daysRemaining > 0 ? Math.floor(remaining / daysRemaining) : 0;

    return {
      daysElapsed,
      daysRemaining,
      streak,
      weeklyAvg,
      allTimeAvg,
      paceStatus,
      paceDiff,
      requiredDaily,
      expectedByNow,
      windowDay,
      windowTotal
    };
  }, [isLoaded, totalPushUps, getEntryForDate, getDaysWithEntries, remaining, yearlyGoal, dailyTarget]);

  const recommendedBoost = useMemo(() => {
    if (!isLoaded) return 0;
    const projectedEOY = Math.round(stats.allTimeAvg * 365);
    const boostOptions = [10, 15, 20, 25, 30];
    const excess = projectedEOY - BASE_GOAL;
    if (excess < 5000) return 0;
    let best = boostOptions[0];
    let bestDiff = Math.abs(excess - best * 1000);
    for (const opt of boostOptions) {
      const diff = Math.abs(excess - opt * 1000);
      if (diff < bestDiff) {
        best = opt;
        bestDiff = diff;
      }
    }
    return best;
  }, [isLoaded, stats.allTimeAvg]);

  const completionDate = useMemo(() => {
    if (!isLoaded || totalPushUps < yearlyGoal) return null;
    return getGoalCompletionDate();
  }, [isLoaded, totalPushUps, yearlyGoal, getGoalCompletionDate]);

  const statCards = useMemo(() => [{
    label: "Today",
    value: `${getEntryForDate(new Date())}`,
    unit: "​",
    icon: null,
    customIcon: <MultiColorTargetIcon size={20} />,
    color: ""
  }, {
    label: "Avg. /d",
    value: `${Math.round(stats.allTimeAvg || 0)}`,
    unit: "​",
    icon: TrendingUp,
    color: "text-primary"
  }, {
    label: "Streak",
    value: `${stats.streak}`,
    unit: "​",
    icon: Flame,
    color: "text-[#FF2C2C]"
  }, {
    label: "Remaining",
    value: `${stats.daysRemaining}`,
    unit: "​",
    icon: Calendar,
    color: "text-[#0ABAB5]"
  }], [stats, getEntryForDate]);

  if (!isLoaded) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>;
  }

  return <div className="min-h-screen bg-background pb-[calc(8rem_+_env(safe-area-inset-bottom,0px))] safe-top">
      {/* Extend above the viewport so the blurred top edge stays off-screen. */}
      <div
        className="absolute -top-32 left-0 right-0 h-[36rem] opacity-80 blur-3xl pointer-events-none animated-aurora"
        style={{
          WebkitMaskImage: "linear-gradient(to bottom, black 53.3333%, transparent 100%)",
          maskImage: "linear-gradient(to bottom, black 53.3333%, transparent 100%)",
        }}
      />

      
      <div className="new-hierarchy relative max-w-lg mx-auto page-container py-[32px] space-y-5">
        <DemoBanner />
        <header className="space-y-3">
          <div className="relative min-h-[52px]"><div className="absolute right-0 top-0 z-20"><HeaderActionMenu userId={authUser?.id ?? null} allEntries={allEntries} onOpenGames={() => setActiveGame("select")} /></div></div>
          <p className="hierarchy-heading text-sm text-muted-foreground">{format(day, "EEE · d MMM")}</p>
          <h1 className="hierarchy-title">Day {challengeDayLabel().day}<span className="text-muted-foreground"> / {challengeDayLabel().total}</span></h1>
        </header>
        <DisciplineTabs hierarchy
          enabled={kb.access !== "none"}
          kettlebell={kb.access !== "none" ? <KettlebellTab hierarchy access={kb.access} liveFrom={kb.flag?.live_from ?? null} /> : null}
        >
        {/* Daily Push-ups + Calendar */}
        <div className="animate-slide-up" data-swipe-zone style={{ animationDelay: "0.1s" }}>
          <DailySection hierarchy between={<GroupActivity />} />
        </div>

        {/* Weekly Overview & Goal Cards Grid */}
        <div className="grid grid-cols-2 gap-4 animate-slide-up" style={{ animationDelay: "0.15s" }}>
          {/* Weekly Overview Card */}
          <WeeklyOverview hierarchy />
        </div>


        <section aria-label="Year goal" className="hierarchy-card card-glass space-y-4">
          <h2 className="hierarchy-card-heading">{challenge}</h2>
          <p className="hierarchy-number"><span aria-label="Completed" className="text-4xl font-black text-primary">{totalPushUps.toLocaleString()}</span><span className="text-xl text-muted-foreground"> / <span aria-label="Goal">{yearlyGoal.toLocaleString()}</span></span></p>
          <PreviewTrack value={totalPushUps} target={yearlyGoal} />
              {/* Inset cut-out group: pace + projected completion */}
              <div className="text-xs text-muted-foreground space-y-2">
                {/* Pace indicator */}
                <div>
                  <p className="text-sm font-medium text-left text-muted-foreground flex items-center gap-1.5">
                    <span
                      className="inline-block w-4 h-4 flex-shrink-0"
                      style={{
                        backgroundColor: "#00C3FF",
                        WebkitMaskImage: `url(${stats.paceStatus === "behind" ? megaphoneAsset.url : rocketAsset.url})`,
                        maskImage: `url(${stats.paceStatus === "behind" ? megaphoneAsset.url : rocketAsset.url})`,
                        WebkitMaskRepeat: "no-repeat",
                        maskRepeat: "no-repeat",
                        WebkitMaskPosition: "center",
                        maskPosition: "center",
                        WebkitMaskSize: "contain",
                        maskSize: "contain",
                      }}
                    />
                    {stats.paceStatus === "on" ? (
                      <span>
                        <span className="font-semibold text-slate-50">±0</span>{" "}
                        push-ups on Target {dailyTarget}/d
                      </span>
                    ) : (
                      <span>
                        <span className="font-semibold text-slate-50">
                          {stats.paceDiff.toLocaleString()}
                        </span>{" "}
                        push-ups {stats.paceStatus === "ahead" ? "above" : "below"} Target {dailyTarget}/d
                      </span>
                    )}
                  </p>
                </div>

                {/* Projected completion date */}
                <div>
                  <p className="text-sm text-muted-foreground text-left flex items-center gap-1.5">
                    {completionDate ? <>
                        <MultiColorTargetIcon className="w-4 h-4 flex-shrink-0" />
                        <span>
                          You completed {Math.round(yearlyGoal / 1000)}k PUS on{" "}
                          <span className="font-semibold text-foreground">
                            {format(completionDate, "MMMM d, yyyy")}
                          </span>
                        </span>
                      </> : stats.allTimeAvg > 0 ? <>
                        <MultiColorTargetIcon className="w-4 h-4 flex-shrink-0" />
                        <span>
                          Hitting {Math.round(yearlyGoal / 1000)}K on{" "}
                          <span className="font-semibold text-foreground">
                            {format(new Date(Date.now() + remaining / stats.allTimeAvg * 24 * 60 * 60 * 1000), "MMMM d, yyyy")}
                          </span>
                        </span>
                      </> : "Start logging push-ups to see your projected completion date"}
                  </p>
                </div>
              </div>        </section>
        </DisciplineTabs>
      </div>

      <BrickBreakerGame isOpen={activeGame === "brickbreaker"} onClose={() => setActiveGame(null)} />
      
      <MiniGameSelectorLayer
        isOpen={activeGame === "select"}
        onClose={() => setActiveGame(null)}
        onSelectBrickBreaker={() => setActiveGame("brickbreaker")}
        onSelectSpaceShooter={() => setActiveGame("spaceshooter")}
      />

      {/* Space Shooter Game */}
      {activeGame === "spaceshooter" && createPortal(
        <div className="fixed inset-0 z-[9999]">
          <SpaceShooterGame onBack={() => setActiveGame(null)} />
        </div>,
        document.body
      )}
    </div>;
};
export default NewTotalPage;
