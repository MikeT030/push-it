import WeekDetails from "@/components/layout/WeekDetails";
import { countWorkouts, workoutProgress } from "@/lib/workouts";
import { GroupWeeklyBars } from "@/components/group/GroupTierBar";
import { groupWeeklyTarget, type GroupTraining } from "@/lib/wePush";
import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { format, startOfWeek, endOfWeek, eachDayOfInterval, addWeeks, isSameDay, subDays } from "date-fns";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import WeeklyBarChart from "./WeeklyBarChart";
import { useGroupEntries, useGroupUserProgress } from "@/hooks/useGroupData";

import { useCalendarYear } from "@/hooks/useCalendarYear";
import { challengeToday, yearStartDate } from "@/lib/challengeYear";

const DAILY_TARGET = 82; // 82 push-ups per day per person


interface WeekOption {
  weekNumber: number;
  startDate: Date;
  endDate: Date;
  label: string;
}

interface DailyGroupEntry {
  date: string;
  total_count: number;
}

interface WeeklyGroupOverviewProps {
  hierarchy?: boolean;
  training?: GroupTraining;
  selectedDate?: Date;
  onSelectedDateChange?: (date: Date) => void;
}

const WeeklyGroupOverview = ({ selectedDate, onSelectedDateChange, training, hierarchy = false }: WeeklyGroupOverviewProps = {}) => {
  const year = useCalendarYear();
  const yearStart = () => yearStartDate(year);
  const { data: pushupEntries, isLoading: entriesLoading } = useGroupEntries();
  const { data: users, isLoading: usersLoading } = useGroupUserProgress();
  const entries = training?.entries ?? pushupEntries;
  const [isOpen, setIsOpen] = useState(false);
  const [selectedWeekIndex, setSelectedWeekIndex] = useState(-1);
  useEffect(() => { setSelectedWeekIndex(-1); }, [year]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const weekRefs = useRef<Map<number, HTMLButtonElement>>(new Map());

  const isLoaded = !entriesLoading && !usersLoading;

  // Group entries by date and sum counts
  const dailyTotals = useMemo<DailyGroupEntry[]>(() => {
    if (!entries) return [];
    const dailyMap = new Map<string, number>();
    entries.forEach((entry) => {
      const current = dailyMap.get(entry.date) || 0;
      dailyMap.set(entry.date, current + entry.count);
    });
    return Array.from(dailyMap.entries()).map(([date, total_count]) => ({
      date,
      total_count,
    }));
  }, [entries]);

  const memberCount = useMemo(() => {
    const cutoff = format(subDays(challengeToday(), 30), "yyyy-MM-dd");
    const ids = new Set<string>();
    (entries ?? []).forEach((e: any) => {
      if (e.date >= cutoff && e.count > 0) ids.add(e.user_id);
    });
    return ids.size;
  }, [entries]);

  // Generate weeks from the shared challenge year
  const weekOptions = useMemo((): WeekOption[] => {
    const today = challengeToday();
    const weeks: WeekOption[] = [];

    let weekStart = new Date(yearStart());
    let weekNumber = 1;
    while (weekStart <= today) {
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
      weeks.push({
        weekNumber,
        startDate: weekStart,
        endDate: weekEnd,
        label: `Week ${weekNumber} (${format(weekStart, "MMM d")} - ${format(weekEnd, "MMM d")})`
      });

      weekStart = addWeeks(startOfWeek(weekEnd, { weekStartsOn: 1 }), 1);
      weekNumber++;
    }
    return weeks; // Oldest first, newest last (left to right)
  }, [year]);

  // Set default to current week (last item) once weekOptions is ready
  useEffect(() => {
    if (weekOptions.length > 0 && selectedWeekIndex === -1) {
      setSelectedWeekIndex(weekOptions.length - 1);
    }
  }, [weekOptions, selectedWeekIndex]);

  // Sync from controlled selectedDate prop
  useEffect(() => {
    if (!selectedDate || weekOptions.length === 0) return;
    const idx = weekOptions.findIndex(
      (w) => selectedDate >= startOfWeek(w.startDate, { weekStartsOn: 1 }) &&
             selectedDate <= endOfWeek(w.startDate, { weekStartsOn: 1 })
    );
    if (idx >= 0 && idx !== selectedWeekIndex) {
      setSelectedWeekIndex(idx);
    }
  }, [selectedDate, weekOptions, selectedWeekIndex]);

  const selectedWeek = selectedWeekIndex >= 0 ? weekOptions[selectedWeekIndex] : weekOptions[weekOptions.length - 1];

  // Scroll to center the selected week
  const scrollToCenter = useCallback((index: number, smooth = true) => {
    const container = scrollRef.current;
    const el = weekRefs.current.get(index);
    if (!container || !el) return;
    const containerWidth = container.offsetWidth;
    const elLeft = el.offsetLeft;
    const elWidth = el.offsetWidth;
    container.scrollTo({
      left: elLeft - containerWidth / 2 + elWidth / 2,
      behavior: smooth ? "smooth" : "instant"
    });
  }, []);

  // Center selected week on mount/visibility
  useEffect(() => {
    if (selectedWeekIndex >= 0) {
      const attemptScroll = () => scrollToCenter(selectedWeekIndex, false);
      const t1 = setTimeout(attemptScroll, 50);
      const t2 = setTimeout(attemptScroll, 200);
      const t3 = setTimeout(attemptScroll, 500);
      return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }
  }, [scrollToCenter, selectedWeekIndex]);

  const getEntryForDate = (date: Date): number => {
    const dateStr = format(date, "yyyy-MM-dd");
    const entry = dailyTotals.find((e) => e.date === dateStr);
    return entry?.total_count ?? 0;
  };

  // Get weekly data for selected week
  const weeklyData = useMemo(() => {
    if (!selectedWeek || !isLoaded) return {
      days: [],
      total: 0,
      percentage: 0,
      weeklyTarget: 0
    };

    const weekStart = startOfWeek(selectedWeek.startDate, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(selectedWeek.startDate, { weekStartsOn: 1 });
    const allDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

    const dailyLogs = allDays.map((day) => {
      const isBeforeYearStart = day < yearStart();
      return {
        date: day,
        count: isBeforeYearStart ? 0 : getEntryForDate(day),
        isToday: isSameDay(day, challengeToday()),
        isBeforeYearStart
      };
    });

    const countableDays = dailyLogs.filter((d) => !d.isBeforeYearStart);
    const total = countableDays.reduce((sum, d) => sum + d.count, 0);
    // Target is per member per day * members * days
    const weeklyTarget = training ? groupWeeklyTarget(training, countableDays.length) : countableDays.length * DAILY_TARGET * Math.max(memberCount, 1);
    const percentage = weeklyTarget > 0 ? Math.round(total / weeklyTarget * 100) : 0;

    return {
      days: dailyLogs,
      total,
      percentage,
      weeklyTarget
    };
  }, [selectedWeek, dailyTotals, isLoaded, memberCount, training, year]);

  const isKb = training?.mode === "kettlebell";
  const weekWorkouts = isKb
    ? countWorkouts(
        training.kettlebell,
        format(weeklyData.days[0]?.date ?? challengeToday(), "yyyy-MM-dd"),
        format(weeklyData.days[6]?.date ?? challengeToday(), "yyyy-MM-dd")
      )
    : 0;
  const kbWorkoutTarget = isKb ? (training.weeklyKbWorkoutsTarget ?? 0) : 0;
  const kbWorkoutPct = isKb ? workoutProgress(weekWorkouts, kbWorkoutTarget) : 0;

  if (!isLoaded) {
    return (
      <div className="bg-card rounded-2xl p-4 animate-pulse">
        <div className="h-6 bg-muted rounded w-1/2 mb-4" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) =>
          <div key={i} className="h-10 bg-muted rounded" />
          )}
        </div>
      </div>);

  }

  if (hierarchy) return <Collapsible open={isOpen} onOpenChange={setIsOpen}><section aria-label="This week" className="hierarchy-card card-glass space-y-4">
    <CollapsibleTrigger asChild><button type="button" className="flex w-full items-center justify-between gap-2 text-left"><h2 className="hierarchy-card-heading">This week</h2><span className="flex items-center gap-2"><span className="text-sm text-muted-foreground"><strong className="text-xl text-foreground">{(isKb ? weekWorkouts : weeklyData.total).toLocaleString()}</strong> / {(isKb ? kbWorkoutTarget : weeklyData.weeklyTarget).toLocaleString()}</span>{isOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}</span></button></CollapsibleTrigger>
    {isKb && <p className="text-xs text-muted-foreground">{weekWorkouts===1 ? "1 workout" : `${weekWorkouts} workouts`} · {weeklyData.total.toLocaleString()} min</p>}
    {training ? <GroupWeeklyBars days={weeklyData.days} dailyTarget={training.dayTarget} training={training} /> : <WeeklyBarChart days={weeklyData.days} dailyTarget={DAILY_TARGET*Math.max(memberCount,1)} />}
    <CollapsibleContent className="space-y-4"><WeekDetails days={weeklyData.days} unit={isKb ? "min" : ""} /><p className="text-xs text-muted-foreground text-center">{isKb ? "Based on saved kettlebell plans" : `Based on ${memberCount} active members (last 30 days)`}</p></CollapsibleContent>
    <div className="flex items-center justify-between text-xs text-muted-foreground"><button aria-label="Previous week" disabled={selectedWeekIndex<=0} onClick={()=>{const index=Math.max(0,selectedWeekIndex-1);setSelectedWeekIndex(index);onSelectedDateChange?.(weekOptions[index].startDate);}}>‹ Previous</button><span>{format(selectedWeek.startDate,"MMM d")} – {format(selectedWeek.endDate,"MMM d")}</span><button aria-label="Next week" disabled={selectedWeekIndex>=weekOptions.length-1} onClick={()=>{const index=Math.min(weekOptions.length-1,selectedWeekIndex+1);setSelectedWeekIndex(index);onSelectedDateChange?.(weekOptions[index].startDate);}}>Next ›</button></div>
  </section></Collapsible>;
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className={hierarchy ? "hierarchy-card card-glass" : "bg-card/40 rounded-2xl p-4 animate-slide-up pt-[10px] mb-[10px] px-4 border border-[#3B404F] pb-[12px]"} style={{ animationDelay: "0.15s" }}>
        <CollapsibleTrigger asChild>
          <button className="flex items-center justify-between w-full text-left hover:opacity-80 transition-opacity mb-[6px] px-[10px] rounded-2xl border-0 py-0 pt-0 pb-0 mt-0">
            <h2 className={hierarchy ? "hierarchy-card-heading" : "text-lg text-foreground font-semibold"}>{hierarchy ? "This week" : "Weekly We Push"}</h2>{hierarchy && <span className="ml-auto mr-2 text-sm text-muted-foreground"><strong className="text-xl text-foreground">{(isKb ? weekWorkouts : weeklyData.total).toLocaleString()}</strong> / {(isKb ? kbWorkoutTarget : weeklyData.weeklyTarget).toLocaleString()}</span>}
            {isOpen ?
            <ChevronDown className="w-5 h-5 text-muted-foreground" /> :

            <ChevronRight className="w-5 h-5 text-muted-foreground" />
            }
          </button>
        </CollapsibleTrigger>

        {!hierarchy && <div className="h-px mb-4 mx-[10px] bg-[#3b404f]" />}

        {/* Horizontally Scrollable Week Selector */}
        <div
          ref={scrollRef}
          data-horizontal-scroll
          className="flex gap-2 overflow-x-auto mb-4 scrollbar-hide -mx-2 px-2 pb-[2px] pt-[2px]"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {weekOptions.map((week, index) => {
            const isSelected = index === selectedWeekIndex;
            return (
              <button
                key={week.weekNumber}
                ref={(el) => {
                  if (el) weekRefs.current.set(index, el);
                }}
                onClick={() => {
                  if (index === selectedWeekIndex) {
                    setIsOpen((prev) => !prev);
                  } else {
                    setSelectedWeekIndex(index);
                    scrollToCenter(index);
                    setIsOpen(true);
                    // Emit first day of selected week, clamped to [yearStart(), today]
                    const monday = startOfWeek(week.startDate, { weekStartsOn: 1 });
                    const today = challengeToday();
                    let target = monday;
                    if (target < yearStart()) target = yearStart();
                    if (target > today) target = today;
                    onSelectedDateChange?.(target);
                  }
                }}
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
                className={`relative overflow-hidden flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-150 ease-out active:translate-y-[1px] active:scale-[0.98] ${
                  isSelected ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <span
                  className="pointer-events-none absolute inset-x-[18%] top-[10%] h-[18%] rounded-full opacity-30"
                  style={{
                    background: 'linear-gradient(to bottom, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 100%)',
                    filter: 'blur(3px)',
                  }}
                />
                <span className="relative">{`CW ${week.weekNumber} · ${format(week.startDate, "MMM d")}`}</span>
              </button>
            );
          })}
        </div>

        {/* Weekly Summary */}
        <div className="flex items-center justify-between p-3 mb-4 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setIsOpen((prev) => !prev)}>
          <div>
            <p className="font-black text-foreground text-xl">{(isKb ? weekWorkouts : weeklyData.total).toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">
              {isKb ? <>{weekWorkouts === 1 ? "workout" : "workouts"} · {weeklyData.total.toLocaleString()} min</> : "Push-Ups"}
            </p>
          </div>
          <div className="text-right">
            {isKb && kbWorkoutTarget === 0 ? (
              <p className="text-sm text-muted-foreground">No kettlebell goals yet</p>
            ) : (
              <>
                <p className="font-bold text-foreground text-xl">{isKb ? kbWorkoutPct : weeklyData.percentage}%</p>
                <p className="text-sm text-muted-foreground">
                  {isKb ? `of ${kbWorkoutTarget.toLocaleString()} ${kbWorkoutTarget === 1 ? "workout" : "workouts"}` : `of ${weeklyData.weeklyTarget.toLocaleString()} target`}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Bar Chart */}
        <div className="mx-[10px]">
          {training ? <GroupWeeklyBars days={weeklyData.days} dailyTarget={training.dayTarget} training={training} /> : <WeeklyBarChart key={selectedWeek?.weekNumber ?? "current"} days={weeklyData.days} dailyTarget={DAILY_TARGET * Math.max(memberCount, 1)} />}
        </div>

        <CollapsibleContent className="space-y-4">

          {/* Daily Logs List */}
          <div>
            {weeklyData.days.map((day, index) => (
              <div key={format(day.date, "yyyy-MM-dd")}>
                <div
                  className={`flex items-center justify-between py-2 px-3 rounded-lg ${
                    day.isBeforeYearStart
                      ? "opacity-40"
                      : day.isToday
                        ? ""
                        : ""
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium w-9 text-left ${day.isToday ? "text-primary" : "text-muted-foreground"}`}>
                      {format(day.date, "EEE")}
                    </span>
                    <span className="text-sm text-muted-foreground w-5 text-left">{format(day.date, "d")}</span>
                    <span className="text-sm text-muted-foreground w-8 text-left">{format(day.date, "MMM")}</span>
                    {day.isToday && (
                      <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full font-medium -ml-1">
                        Today
                      </span>
                    )}
                  </div>
                  <span
                    className={`font-bold ${
                      day.isBeforeYearStart ? "text-muted-foreground" : day.count > 0 ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {day.isBeforeYearStart ? "—" : day.count > 0 ? day.count.toLocaleString() : "—"}
                  </span>
                </div>
                {index < weeklyData.days.length - 1 && (
                  <div className="h-px mx-3" style={{ backgroundColor: "var(--divider)" }} />
                )}
              </div>
            ))}
          </div>

          {/* Member count note */}
          <p className="text-xs text-muted-foreground text-center">
            {training?.mode === "kettlebell" ? "Based on saved kettlebell plans" : <>Based on {training?.memberCount ?? memberCount} active {(training?.memberCount ?? memberCount) === 1 ? "member" : "members"} (last 30 days)</>}
          </p>
        </CollapsibleContent>
      </div>
    </Collapsible>);

};

export default WeeklyGroupOverview;
