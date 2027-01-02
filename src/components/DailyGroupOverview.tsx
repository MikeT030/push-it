import WorkoutCount from "@/components/kettlebell/WorkoutCount";
import { countWorkouts } from "@/lib/workouts";
import { GroupHorizontalTierBar } from "@/components/group/GroupTierBar";
import { buildSegments, segmentTooltip } from "@/lib/demoDisciplineConfig";
import { DEFAULT_MINUTE_FACTOR } from "@/lib/kettlebell";
import { type GroupTraining } from "@/lib/wePush";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { format, eachDayOfInterval, isSameDay, subDays } from "date-fns";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useGroupEntries, useGroupProfiles, useGroupUserProgress } from "@/hooks/useGroupData";
import { useAuth } from "@/contexts/AuthContext";
import { useCounterActivities } from "@/hooks/useCounterActivities";

import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";

import PillFlame from "./PillFlame";




import { useCalendarYear } from "@/hooks/useCalendarYear";
import { challengeToday, yearStartDate } from "@/lib/challengeYear";

const DAILY_TARGET = 82; // 82 push-ups per day per person


interface DayOption {
  date: Date;
  label: string;
  isToday: boolean;
}

interface MemberContribution {
  user_id: string;
  display_name: string | null;
  count: number;
  goal: number;
}

interface MemberBarProps {
  cycleKey: string;
  name: string;
  count: number;
  memberPct: number;
  isOpen: boolean;
  showCounterActivity?: boolean;
}

const MemberBar = ({ cycleKey, name, count, memberPct, isOpen, showCounterActivity }: MemberBarProps) => {
  const barRef = useRef<HTMLDivElement>(null);
  const [animate, setAnimate] = useState(false);

  // Reset and replay animation whenever the day selection (or open state) changes.
  useEffect(() => {
    setAnimate(false);
    const el = barRef.current;
    if (el) {
      // Force a reflow so the next paint sees the reset width.
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      el.offsetHeight;
    }
    if (!isOpen) return;
    const r1 = requestAnimationFrame(() => {
      const r2 = requestAnimationFrame(() => setAnimate(true));
      (barRef as any).__r2 = r2;
    });
    return () => {
      cancelAnimationFrame(r1);
      const r2 = (barRef as any).__r2;
      if (r2) cancelAnimationFrame(r2);
    };
  }, [cycleKey, isOpen]);

  const tierColor =
    count === 0
      ? "#3B404F"
      : memberPct >= 401
      ? "#FF8C00"
      : memberPct >= 301
      ? "#FF3366"
      : memberPct >= 201
      ? "#C029DE"
      : memberPct >= 101
      ? "#7036FF"
      : "#0ABAB5";

  const denom = Math.max(memberPct, 1);
  const rawStops: { color: string; x: number }[] = [
    { color: "#0ABAB5", x: 0 },
    { color: "#0ABAB5", x: 100 },
    { color: "#7036FF", x: 100 },
    { color: "#7036FF", x: 200 },
    { color: "#C029DE", x: 200 },
    { color: "#C029DE", x: 300 },
    { color: "#FF3366", x: 300 },
    { color: "#FF3366", x: 400 },
    { color: "#FF8C00", x: 400 },
    { color: "#FF8C00", x: 500 },
  ];
  const gradient = `linear-gradient(to right, ${rawStops
    .map((s) => `${s.color} ${(s.x / denom) * 100}%`)
    .join(", ")})`;
  const boundaries: { x: number; outer: string; inner: string }[] = [
    { x: 100, outer: "#0ABAB5", inner: "#7036FF" },
    { x: 200, outer: "#7036FF", inner: "#C029DE" },
    { x: 300, outer: "#C029DE", inner: "#FF3366" },
    { x: 400, outer: "#FF3366", inner: "#FF8C00" },
  ].filter((b) => memberPct > b.x);

  const clipStyle = {
    clipPath: animate ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)",
    WebkitClipPath: animate ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)",
    transition:
      "clip-path 1600ms cubic-bezier(0.16, 1, 0.3, 1), -webkit-clip-path 1600ms cubic-bezier(0.16, 1, 0.3, 1)",
  } as const;

  const fillEndPct = Math.min(memberPct, 100);

  // Final sweep colors: the last two colors of the highest tier reached.
  const sweep =
    memberPct >= 401
      ? { from: "#FF3366", to: "#FF8C00" }
      : memberPct >= 301
      ? { from: "#C029DE", to: "#FF3366" }
      : memberPct >= 201
      ? { from: "#7036FF", to: "#C029DE" }
      : memberPct >= 101
      ? { from: "#0ABAB5", to: "#7036FF" }
      : null;


  return (
    <div className="py-3 px-3 flex items-center gap-3">
      <div className="flex items-center w-16 shrink-0">
        <span className="text-sm text-foreground truncate">{name}</span>
      </div>

      {/* Track + animated fill */}
      <div className="flex-1 relative h-2 rounded-full bg-white/5 mr-2">
        <div
          ref={barRef}
          className="absolute inset-0 rounded-full overflow-hidden"
          style={clipStyle}
        >
          {memberPct < 100 ? (
            <div
              className="h-full rounded-full"
              style={{ width: `${memberPct}%`, backgroundColor: "#0ABAB5" }}
            />
          ) : (
            <>
              <div
                className="h-full w-full rounded-full"
                style={{ background: gradient }}
              />
              {boundaries.map((b) => (
                <div
                  key={b.x}
                  className="absolute top-1/2 rounded-full flex items-center justify-center"
                  style={{
                    left: `${(b.x / denom) * 100}%`,
                    width: 6,
                    height: 6,
                    transform: "translate(-50%, -50%)",
                    backgroundColor: b.outer,
                  }}
                >
                  <div
                    className="rounded-full"
                    style={{ width: 3, height: 3, backgroundColor: b.inner }}
                  />
                </div>
              ))}
            </>
          )}

          {/* Final sweep: paint bar right-to-left with last tier's two colors */}
          {sweep && (
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: `linear-gradient(to right, ${sweep.from}, ${sweep.to})`,
                clipPath: animate ? "inset(0 0 0 0%)" : "inset(0 0 0 100%)",
                WebkitClipPath: animate ? "inset(0 0 0 0%)" : "inset(0 0 0 100%)",
                transition:
                  "clip-path 900ms cubic-bezier(0.65, 0, 0.35, 1) 1700ms, -webkit-clip-path 900ms cubic-bezier(0.65, 0, 0.35, 1) 1700ms",
              }}
            />
          )}
        </div>


        {/* Count badge attached to tip of bar */}
        <div
          className="absolute top-1/2 flex items-center justify-center rounded-full bg-background border-2 pointer-events-none"
          style={{
            borderColor: memberPct >= 401 ? "#FF2C2C" : tierColor,
            minWidth: "44px",
            height: "22px",
            padding: "0 6px",
            left: `${animate ? fillEndPct : 0}%`,
            transform: "translate(-50%, -50%)",
            transition:
              "left 1600ms cubic-bezier(0.16, 1, 0.3, 1), opacity 400ms ease",
            opacity: animate ? 1 : 0,
            boxShadow: memberPct >= 401 ? "var(--flame-pill-glow, 0 0 14px rgba(255,90,0,0.7))" : undefined,
          }}
        >
          {memberPct >= 401 && <PillFlame width={44} height={22} />}
          <span className="text-[11px] font-bold leading-none text-white relative">
            {count.toLocaleString()}
          </span>
        </div>

      </div>

      <div className="w-5 shrink-0 flex items-center justify-end">
        {showCounterActivity && (
          <img
            src={kettleBellAsset.url}
            alt=""
            className="w-4 h-4"
            style={{ filter: 'brightness(0) invert(1)' }}
          />
        )}
      </div>
    </div>
  );
};

interface GroupProgressBarProps {
  cycleKey: string;
  percentage: number;
  dayTotal: number;
}

const GroupProgressBar = ({ cycleKey, percentage, dayTotal }: GroupProgressBarProps) => {
  const barRef = useRef<HTMLDivElement>(null);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    setAnimate(false);
    const el = barRef.current;
    if (el) {
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      el.offsetHeight;
    }
    const r1 = requestAnimationFrame(() => {
      const r2 = requestAnimationFrame(() => setAnimate(true));
      (barRef as any).__r2 = r2;
    });
    return () => {
      cancelAnimationFrame(r1);
      const r2 = (barRef as any).__r2;
      if (r2) cancelAnimationFrame(r2);
    };
  }, [cycleKey]);

  if (dayTotal === 0) {
    return <div className="h-2 rounded-full relative mb-4 bg-white/5" />;
  }

  const denom = Math.max(percentage, 1);
  const rawStops: { color: string; x: number }[] = [
    { color: "#0ABAB5", x: 0 },
    { color: "#0ABAB5", x: 100 },
    { color: "#7036FF", x: 100 },
    { color: "#7036FF", x: 200 },
    { color: "#C029DE", x: 200 },
    { color: "#C029DE", x: 300 },
    { color: "#FF3366", x: 300 },
    { color: "#FF3366", x: 400 },
    { color: "#FF8C00", x: 400 },
    { color: "#FF8C00", x: 500 },
  ];
  const gradient = `linear-gradient(to right, ${rawStops
    .map((s) => `${s.color} ${(s.x / denom) * 100}%`)
    .join(", ")})`;
  const boundaries: { x: number; outer: string; inner: string }[] = [
    { x: 100, outer: "#0ABAB5", inner: "#7036FF" },
    { x: 200, outer: "#7036FF", inner: "#C029DE" },
    { x: 300, outer: "#C029DE", inner: "#FF3366" },
    { x: 400, outer: "#FF3366", inner: "#FF8C00" },
  ].filter((b) => percentage > b.x);

  const clipStyle = {
    clipPath: animate ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)",
    WebkitClipPath: animate ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)",
    transition:
      "clip-path 1600ms cubic-bezier(0.16, 1, 0.3, 1), -webkit-clip-path 1600ms cubic-bezier(0.16, 1, 0.3, 1)",
  } as const;

  const sweep =
    percentage >= 401
      ? { from: "#FF3366", to: "#FF8C00" }
      : percentage >= 301
      ? { from: "#C029DE", to: "#FF3366" }
      : percentage >= 201
      ? { from: "#7036FF", to: "#C029DE" }
      : percentage >= 101
      ? { from: "#0ABAB5", to: "#7036FF" }
      : null;


  return (
    <div className="h-2 rounded-full relative mb-4 bg-white/5">
      <div
        ref={barRef}
        className="absolute inset-0 rounded-full overflow-hidden"
        style={clipStyle}
      >
        {percentage < 100 ? (
          <div
            className="h-full rounded-full"
            style={{ width: `${percentage}%`, backgroundColor: "#0ABAB5" }}
          />
        ) : (
          <>
            <div
              className="h-full w-full rounded-full"
              style={{ background: gradient }}
            />
            {boundaries.map((b) => (
              <div
                key={b.x}
                className="absolute top-1/2 rounded-full flex items-center justify-center"
                style={{
                  left: `${(b.x / denom) * 100}%`,
                  width: 6,
                  height: 6,
                  transform: "translate(-50%, -50%)",
                  backgroundColor: b.outer,
                }}
              >
                <div
                  className="rounded-full"
                  style={{ width: 3, height: 3, backgroundColor: b.inner }}
                />
              </div>
            ))}
          </>
        )}

        {sweep && (
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: `linear-gradient(to right, ${sweep.from}, ${sweep.to})`,
              clipPath: animate ? "inset(0 0 0 0%)" : "inset(0 0 0 100%)",
              WebkitClipPath: animate ? "inset(0 0 0 0%)" : "inset(0 0 0 100%)",
              transition:
                "clip-path 900ms cubic-bezier(0.65, 0, 0.35, 1) 1700ms, -webkit-clip-path 900ms cubic-bezier(0.65, 0, 0.35, 1) 1700ms",
            }}
          />
        )}
      </div>
    </div>

  );
};

interface DailyGroupOverviewProps {
  hierarchy?: boolean;
  training?: GroupTraining;
  selectedDate?: Date;
  onSelectedDateChange?: (date: Date) => void;
}

const DailyGroupOverview = ({ selectedDate, onSelectedDateChange, training, hierarchy = false }: DailyGroupOverviewProps = {}) => {

  const entriesQuery = useGroupEntries();
  const profilesQuery = useGroupProfiles();
  const usersQuery = useGroupUserProgress();
  const { user } = useAuth();
  const year = useCalendarYear();
  const yearStart = () => yearStartDate(year);

  const [isOpen, setIsOpen] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(-1);
  useEffect(() => { setSelectedDayIndex(-1); }, [year]);
  const { hasCounterActivity } = useCounterActivities();
  const scrollRef = useRef<HTMLDivElement>(null);
  const dayRefs = useRef<Map<number, HTMLButtonElement>>(new Map());


  const isLoaded =
    !entriesQuery.isLoading && !profilesQuery.isLoading && !usersQuery.isLoading;
  const allEntries = training?.entries ?? entriesQuery.data ?? [];

  const profiles = useMemo(() => {
    const map = new Map<string, { name: string | null; goal: number }>();
    (profilesQuery.data || []).forEach((p) => {
      map.set(p.id, { name: p.display_name, goal: p.yearly_goal });
    });
    return map;
  }, [profilesQuery.data]);

  const memberCount = useMemo(() => {
    const cutoff = format(subDays(challengeToday(), 30), "yyyy-MM-dd");
    const ids = new Set<string>();
    allEntries.forEach((e: any) => {
      if (e.date >= cutoff && e.count > 0) ids.add(e.user_id);
    });
    return ids.size;
  }, [allEntries]);

  // Generate day options from year start to today
  const dayOptions = useMemo((): DayOption[] => {
    const today = challengeToday();
    const days = eachDayOfInterval({ start: yearStart(), end: today });

    return days.map((date) => ({
      date,
      label: format(date, "EEEE, MMM d"),
      isToday: isSameDay(date, today)
    })); // Oldest first, newest last (left to right)
  }, [year]);

  // Set default to today (last item) once dayOptions is ready
  useEffect(() => {
    if (dayOptions.length > 0 && selectedDayIndex === -1) {
      setSelectedDayIndex(dayOptions.length - 1);
    }
  }, [dayOptions, selectedDayIndex]);

  // Sync from controlled prop
  useEffect(() => {
    if (!selectedDate || dayOptions.length === 0) return;
    const idx = dayOptions.findIndex((d) => isSameDay(d.date, selectedDate));
    if (idx >= 0 && idx !== selectedDayIndex) {
      setSelectedDayIndex(idx);
    }
  }, [selectedDate, dayOptions, selectedDayIndex]);

  const selectedDay = selectedDayIndex >= 0 ? dayOptions[selectedDayIndex] : dayOptions[dayOptions.length - 1];

  // Scroll to a day. For today (last item) align to the right edge so the
  // current day and previous days are visible without empty space to the right.
  const scrollToCenter = useCallback((index: number, smooth = true) => {
    const container = scrollRef.current;
    const el = dayRefs.current.get(index);
    if (!container || !el) return;
    const containerWidth = container.offsetWidth;
    const elLeft = el.offsetLeft;
    const elWidth = el.offsetWidth;
    const isLast = index === dayOptions.length - 1;
    const targetLeft = isLast
      ? container.scrollWidth - containerWidth
      : elLeft - containerWidth / 2 + elWidth / 2;
    container.scrollTo({
      left: targetLeft,
      behavior: smooth ? "smooth" : "instant"
    });
  }, [dayOptions.length]);

  // Center selected day on mount/visibility
  useEffect(() => {
    if (selectedDayIndex >= 0) {
      const attemptScroll = () => scrollToCenter(selectedDayIndex, false);
      // Multiple attempts to handle tab visibility timing
      const t1 = setTimeout(attemptScroll, 50);
      const t2 = setTimeout(attemptScroll, 200);
      const t3 = setTimeout(attemptScroll, 500);
      return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }
  }, [scrollToCenter, selectedDayIndex]);

  // Calculate data for selected day
  const selectedDateStr = selectedDay ? format(selectedDay.date, "yyyy-MM-dd") : "";

  const { dayTotal, memberContributions } = useMemo(() => {
    const dayEntries = allEntries.filter((e) => e.date === selectedDateStr);

    // Group by user and sum their counts
    const userTotals = new Map<string, number>();
    dayEntries.forEach((entry) => {
      const current = userTotals.get(entry.user_id) || 0;
      userTotals.set(entry.user_id, current + entry.count);
    });

    const contributions: MemberContribution[] = Array.from(userTotals.entries()).
    map(([user_id, count]) => {
      const profile = profiles.get(user_id);
      return {
        user_id,
        display_name: profile?.name ?? null,
        count,
        goal: profile?.goal ?? 29930,
      };
    }).
    filter(c => !training || c.count > 0).sort((a, b) => b.count - a.count);

    const total = contributions.reduce((sum, c) => sum + c.count, 0);

    return { dayTotal: total, memberContributions: contributions };
  }, [allEntries, selectedDateStr, profiles, training]);

  const dailyTarget = training?.dayTarget ?? DAILY_TARGET * Math.max(memberCount, 1);
  const percentage = dailyTarget > 0 ? Math.round(dayTotal / dailyTarget * 100) : 0;

  if (!isLoaded) {
    return (
      <div className="bg-card rounded-2xl p-4 animate-pulse">
        <div className="h-6 bg-muted rounded w-1/2 mb-4" />
        <div className="h-16 bg-muted rounded" />
      </div>);

  }

  if (hierarchy) {
    const rows = (all: boolean) => <div className="space-y-5">{(all ? memberContributions : memberContributions.slice(0,4)).map(member => <div key={member.user_id} className="flex items-center gap-3 min-w-0">
      <span className="w-16 text-xs break-words shrink-0">{member.display_name || "Member"}</span>
      <div className="flex flex-1 min-w-0 pl-5"><GroupHorizontalTierBar segments={buildSegments({pushups:member.count}, DEFAULT_MINUTE_FACTOR)} pct={member.count / Math.max(1,member.goal/365)*100} label={member.count.toLocaleString()} tooltip={`${member.count.toLocaleString()} PU`} /></div>
      <strong className="text-sm w-10 text-right shrink-0">{member.count.toLocaleString()}</strong>
    </div>)}</div>;
    return <Collapsible open={isOpen} onOpenChange={setIsOpen}><section aria-label="Group today" className="hierarchy-card card-glass space-y-4">
      <CollapsibleTrigger asChild><button type="button" className="flex w-full items-center justify-between gap-2 text-left"><h2 className="hierarchy-card-heading">Today</h2><span className="flex items-center gap-2"><span className="text-sm text-muted-foreground"><strong className="text-xl text-foreground">{dayTotal.toLocaleString()}</strong> / {dailyTarget.toLocaleString()}</span>{isOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}</span></button></CollapsibleTrigger>
      <GroupProgressBar cycleKey={`day-${selectedDayIndex}-${dayTotal}-${percentage}`} percentage={percentage} dayTotal={dayTotal} />
      {!isOpen && rows(false)}<CollapsibleContent className="space-y-4">{rows(true)}<p className="text-xs text-muted-foreground text-center">Based on {memberCount} active members (last 30 days)</p></CollapsibleContent>
      <div className="flex justify-end"><button className="text-xs text-primary" onClick={()=>setIsOpen(open=>!open)}>{isOpen ? "Show less" : `All ${profiles.size} ›`}</button></div>
    </section></Collapsible>;
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="bg-card/40 rounded-2xl p-4 animate-slide-up pt-[10px] mb-[10px] px-4 border border-[#3B404F] pb-[12px]">
        <CollapsibleTrigger asChild>
          <button className="flex items-center justify-between w-full text-left hover:opacity-80 transition-opacity mb-[6px] pl-[10px] rounded-2xl border-0 py-0 pt-0 pb-0 mt-0">
            <h2 className="text-lg text-foreground font-semibold">Daily We Push</h2>
            {isOpen ?
            <ChevronDown className="w-5 h-5 text-muted-foreground" /> :

            <ChevronRight className="w-5 h-5 text-muted-foreground" />
            }
          </button>
        </CollapsibleTrigger>

        <div className="h-px mb-4 mx-[10px] bg-[#3b404f]" />

        {/* Horizontally Scrollable Day Selector */}
        <div
          ref={scrollRef}
          data-horizontal-scroll
          className="flex gap-2 overflow-x-auto mb-4 scrollbar-hide -mx-2 px-2 pb-[2px] pt-[2px]"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {dayOptions.map((day, index) => {
            const isSelected = index === selectedDayIndex;
            return (
              <button
                key={format(day.date, "yyyy-MM-dd")}
                ref={(el) => {
                  if (el) dayRefs.current.set(index, el);
                }}
                onClick={() => {
                  if (index === selectedDayIndex) {
                    setIsOpen((prev) => !prev);
                  } else {
                    setSelectedDayIndex(index);
                    scrollToCenter(index);
                    setIsOpen(true);
                    onSelectedDateChange?.(day.date);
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
                <span className="relative">
                  {format(day.date, "EEE, MMM d")}
                  {day.isToday && " · Today"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Daily Summary */}
        <div className="flex items-center justify-between p-3 mb-4 cursor-pointer hover:opacity-80 transition-opacity pl-[10px] pt-[10px] pr-[10px] pb-[10px]" onClick={() => setIsOpen((prev) => !prev)}>
          <div>
            <p className="font-black text-foreground text-xl">{dayTotal.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">{training?.mode === "kettlebell" ? <>Minutes · <WorkoutCount count={countWorkouts(training.kettlebell, selectedDateStr, selectedDateStr)} /></> : "Push-Ups"}</p>
          </div>
          <div className="text-right">
          {training?.mode === "kettlebell" && dailyTarget === 0 ? <p className="text-sm text-muted-foreground">No kettlebell goals yet</p> : <><p className="font-bold text-white text-xl">{percentage}%</p><p className="text-sm text-muted-foreground">of {dailyTarget.toLocaleString()} target</p></>}
          </div>
        </div>

        {/* Progress bar with tier boundaries */}
        <div className="px-[10px]">
          <GroupProgressBar
            cycleKey={`day-${selectedDayIndex}-${dayTotal}-${percentage}`}
            percentage={percentage}
            dayTotal={dayTotal}
          />
        </div>

        <CollapsibleContent className="space-y-4">

          {/* Member Contributions List */}
          {memberContributions.length > 0 ?
          <div>
              {memberContributions.map((member, index) => {
                const personalTarget = Math.max(1, training?.dayMemberTargets.get(member.user_id) ?? member.goal / 365);
                const memberPct = (member.count / personalTarget) * 100;
                return (
                <div key={member.user_id}>
                  {training ? <div className="py-3 px-3 flex items-center gap-3">
                    <span className="text-sm text-foreground truncate w-16 shrink-0">{member.display_name || "Member"}</span>
                    <GroupHorizontalTierBar segments={buildSegments(training.mode === "combined" ? {
                      pushups: training.pushups.filter(e=>e.user_id===member.user_id && e.date===selectedDateStr).reduce((s,e)=>s+e.count,0),
                      kettlebell: training.kettlebell.filter(e=>e.user_id===member.user_id && e.date===selectedDateStr).reduce((s,e)=>s+e.minutes,0),
                    } : { kettlebell: member.count }, DEFAULT_MINUTE_FACTOR)} pct={memberPct} label={member.count.toLocaleString()}
                    tooltip={training.mode === "combined" ? segmentTooltip(buildSegments({
                      pushups: training.pushups.filter(e=>e.user_id===member.user_id && e.date===selectedDateStr).reduce((s,e)=>s+e.count,0),
                      kettlebell: training.kettlebell.filter(e=>e.user_id===member.user_id && e.date===selectedDateStr).reduce((s,e)=>s+e.minutes,0),
                    }, DEFAULT_MINUTE_FACTOR), DEFAULT_MINUTE_FACTOR) : undefined}/>
                  </div> : <MemberBar
                    cycleKey={`${selectedDateStr}-${isOpen}`}
                    name={member.display_name || "Member"}
                    count={member.count}
                    memberPct={memberPct}
                    isOpen={isOpen}
                    showCounterActivity={hasCounterActivity(selectedDateStr, member.user_id)}

                  />}
                  {index < memberContributions.length - 1 && (
                    <div className="h-px mx-3" style={{ backgroundColor: "var(--divider)" }} />
                  )}
                </div>
                );
              })}
            </div> :

          <p className="text-sm text-muted-foreground text-center py-2">
              {training ? "No activity logged for this day" : "No push-ups logged for this day"}
            </p>
          }

          {/* Member count note */}
          <p className="text-xs text-muted-foreground text-center">
            {training?.mode === "kettlebell" ? "Based on saved kettlebell plans" : <>Based on {training?.memberCount ?? memberCount} active {(training?.memberCount ?? memberCount) === 1 ? "member" : "members"} (last 30 days)</>}
          </p>
        </CollapsibleContent>
      </div>
    </Collapsible>);

};

export default DailyGroupOverview;
