import { PreviewTrack } from "@/components/admin/hierarchy/PreviewMotion";
import ProductionCalendar from "@/components/admin/hierarchy/ProductionCalendar";
import GroupActivity from "@/components/layout/GroupActivity";
import WorkoutMarker from "./WorkoutMarker";
import { countWorkouts, projectWorkoutGoalDate, remainingWorkouts, workoutLabel, workoutPaceStatus, workoutProgress } from "@/lib/workouts";
import { projectedWorkoutCount } from "@/lib/yearlyTrainingSetup";
import { useState } from "react";
import { addDays, differenceInDays, endOfWeek, format, isSameDay, startOfWeek, startOfYear, subDays } from "date-fns";
import { Minus, TrendingUp, ChevronDown, ChevronRight } from "lucide-react";
import rocketAsset from "@/assets/rocket.svg.asset.json";
import megaphoneAsset from "@/assets/megaphone.svg.asset.json";
import ProgressRing from "@/components/ProgressRing";
import MultiColorTargetIcon from "@/components/MultiColorTargetIcon";
import { DemoVerticalTierBar } from "@/components/admin/disciplines/DemoTierBar";
import { buildSegments, tierColor } from "@/lib/demoDisciplineConfig";
import {
  dayKey, formatHours, kbStep, kbTargets, projectGoalDate, sumRange, sumYear, toPU,
  type DemoEntries, type Discipline, type KbLevel, type KbStyle, type LastWorkoutIndicator,
} from "@/lib/kettlebell";

/** Presentational Daily / Calendar / Weekly / Yearly cards for one discipline. Data comes in through `ctx`. */

const glassBtn: React.CSSProperties = {
  background: "var(--glass-btn-bg, radial-gradient(circle at 50% 55%, rgba(42,47,58,0.55) 0%, rgba(31,36,46,0.45) 60%, rgba(22,26,34,0.35) 100%))",
  backdropFilter: "blur(6px) saturate(1.2)",
  WebkitBackdropFilter: "blur(6px) saturate(1.2)",
  boxShadow: "var(--glass-btn-inset, inset 0 2px 4px rgba(0,0,0,0.55)), inset 0 -1px 2px rgba(255,255,255,0.07), inset 0 0 0 1px rgba(255,255,255,0.06), 0 2px 6px rgba(0,0,0,0.3)",
};
export const card = "bg-card/40 rounded-2xl border border-[#3B404F] p-4";

export interface Ctx {
  pushups: DemoEntries; kettlebell: DemoEntries; factor: number; puTarget: number; level: KbLevel; style: KbStyle; workouts: number;
}

export interface TeaserInfo { label: string; message: string; onTap: () => void }

export interface DailyStat { label: string; value: string }

const LastWorkoutBlock = ({ indicator }: { indicator: LastWorkoutIndicator }) => (
  <div className="absolute right-[10px] top-0 flex flex-col items-end text-right" data-testid="last-workout">
    <p className="text-sm text-muted-foreground font-medium">Last workout</p>
    <p className="font-black text-[#a7a8aa] text-xl">{indicator.value}{indicator.value !== "–" && <span className="text-xs font-normal ml-1">min</span>}</p>
    <p className="text-xs text-muted-foreground">{indicator.dateLabel}</p>
  </div>
);

/** The Daily card of one discipline: today's number, the ring button and the stat strip. Shared with the "What's new" teaser previews. */
export const DailyDisciplineCard = ({ d, todayCount, dailyTarget, progress, step, onAdjust, combined, stats, lastWorkout, hierarchy = false, disabled = false }: {
  d: Discipline; todayCount: number; dailyTarget: number; progress: number;
  /** Kettlebell minutes one tap adds; only used for the minus button's label. */
  step: number;
  onAdjust: (dir: 1 | -1) => void;
  combined?: { total: number; pushups: number; kbMin: number };
  /** Leave out to draw the card without its stat strip (teaser previews). */
  stats?: DailyStat[];
  lastWorkout?: LastWorkoutIndicator;
  hierarchy?: boolean; disabled?: boolean;
}) => {
  const isKb = d === "kettlebell";
  const fmt = (n: number) => n.toLocaleString();
  return (
      <div className={hierarchy ? "hierarchy-card card-glass" : `${card} pt-5`} data-testid={`daily-${d}`} data-swipe-zone>
        <div className="relative flex flex-col items-center text-center">
          <p className={hierarchy ? "hierarchy-card-heading absolute left-0 top-0" : "text-sm text-muted-foreground font-medium"}>Today</p>
          <p className={hierarchy ? "text-6xl font-black mt-8" : "text-5xl font-black text-foreground"}>{todayCount}{hierarchy && <span className="text-2xl font-normal text-muted-foreground"> / {dailyTarget} min</span>}</p>
          {isKb && !hierarchy && <p className="text-sm text-muted-foreground"><span className="font-bold text-foreground">{todayCount} / {dailyTarget}</span> min</p>}
          <span className="font-bold text-primary mt-1">{Math.round(progress)}%</span>
          {lastWorkout && <LastWorkoutBlock indicator={lastWorkout} />}
        </div>
        <div className="relative flex items-center justify-center mt-5">
          <button
            onClick={() => onAdjust(-1)} disabled={disabled || todayCount <= 0}
            aria-label={isKb ? `Remove ${step} minutes` : "Decrease"}
            className="absolute left-1/2 -translate-x-[calc(69px+1rem+22px+30px)] w-11 h-11 rounded-full flex items-center justify-center text-slate-100 disabled:opacity-40 active:scale-[0.98]"
            style={glassBtn}
          >
            <Minus className="w-5 h-5" />
          </button>
          <button disabled={disabled} className="disabled:opacity-40" onClick={() => onAdjust(1)} aria-label="PUSH IT">
            <ProgressRing progress={progress} size={138} strokeWidth={7} enableAnimation={false} enableOuterGlow label="Push it" />
          </button>
        </div>
{combined && (
        <p className="text-xs text-muted-foreground text-center mt-4">
          Total today: <span className="font-bold text-foreground">{fmt(combined.total)} PU</span> ({fmt(combined.pushups)} push-ups + {combined.kbMin} kb min)
        </p>
        )}
        {stats && stats.length > 0 ? (
        <div data-horizontal-scroll aria-label="Today key figures" className="flex gap-4 pt-4 mt-3 border-t border-[#3B404F] mx-[10px] pb-2 overflow-x-auto scrollbar-hide">
          {stats.map((s, i) => (
            <div key={s.label} className="flex-shrink-0 flex items-start gap-2 min-w-[90px]">
              {i === 2 ? <MultiColorTargetIcon className="w-5 h-5" /> : <TrendingUp className={`w-5 h-5 ${i === 0 ? "text-[#d291df]" : "text-primary"}`} />}
              <div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-xl font-black text-foreground">{s.value}</p>
              </div>
            </div>
          ))}
        </div>
        ) : <div className="pb-5" />}
      </div>
  );
};

const DisciplinePanel = ({ d, ctx, onAdjust, weekIdx, setWeekIdx, weeks, showCombined = true, teaser, lastWorkout, hierarchy = false, selectedDate, onSelectedDateChange, canEdit = true }: {
  d: Discipline; ctx: Ctx; onAdjust: (d: Discipline, dir: 1 | -1) => void;
  weekIdx: number; setWeekIdx: (i: number) => void; weeks: Date[];
  /** Combined push-up + kettlebell lines; off wherever kettlebell values must stay hidden. */
  showCombined?: boolean;
  /** Preview mode: muted button that only announces the start, empty cards, nothing can be logged. */
  teaser?: TeaserInfo;
  lastWorkout?: LastWorkoutIndicator;
  hierarchy?: boolean; selectedDate?: Date; onSelectedDateChange?: (date: Date) => void; canEdit?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState<"day" | "week" | "year">("year");
  const today = new Date();
  const isKb = d === "kettlebell";
  const entries = isKb ? ctx.kettlebell : ctx.pushups;
  const unit = isKb ? "min" : "PU";
  const kbT = kbTargets(ctx.level, ctx.workouts);
  const dailyTarget = isKb ? kbT.daily : ctx.puTarget;
  const yearlyGoal = isKb ? kbT.yearly : ctx.puTarget * 365;
  const todayCount = entries[dayKey(hierarchy && selectedDate ? selectedDate : today)] ?? 0;
  const progress = dailyTarget > 0 ? (todayCount / dailyTarget) * 100 : 0;

  const weekStart = weeks[weekIdx];
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const workoutEntries = Object.entries(entries).map(([date, minutes]) => ({ date, minutes }));
  const weekWorkouts = countWorkouts(workoutEntries, dayKey(weekStart), dayKey(weekEnd));
  const weekTotal = sumRange(entries, weekStart, weekEnd);
  const weekTarget = isKb ? kbT.weekly : ctx.puTarget * 7;
  const weekPct = weekTarget > 0 ? Math.round((weekTotal / weekTarget) * 100) : 0;
  const weekWorkoutPct = workoutProgress(weekWorkouts, ctx.workouts);
  const maxBar = Math.max(dailyTarget, ...weekDays.map((x) => entries[dayKey(x)] ?? 0));

  const year = today.getFullYear();
  const total = sumYear(entries, year);
  const remaining = Math.max(0, yearlyGoal - total);
  const dayOfYear = differenceInDays(today, startOfYear(today)) + 1;
  const daysInYear = differenceInDays(new Date(year + 1, 0, 1), startOfYear(today));
  const maxDay = Math.max(0, ...Object.entries(entries).filter(([k]) => k.startsWith(`${year}-`)).map(([, v]) => v));
  const activeKeys = Object.keys(entries).filter((k) => k.startsWith(`${year}-`) && entries[k] > 0).sort();
  const spanDays = activeKeys.length ? differenceInDays(today, new Date(activeKeys[0])) + 1 : 0;
  const perDay = spanDays > 0 ? total / spanDays : 0;
  const goalDate = projectGoalDate(total, yearlyGoal, perDay, today);
  const expected = Math.round(spanDays * (yearlyGoal / daysInYear));
  const below = total < expected;
  const yearWorkouts = countWorkouts(workoutEntries, `${year}-01-01`, `${year}-12-31`);
  const yearGoalWorkouts = isKb ? projectedWorkoutCount(yearlyGoal, kbT.daily) : 0;
  const kbGoalDate = isKb ? projectWorkoutGoalDate(yearWorkouts, yearGoalWorkouts, ctx.workouts, today) : null;
  const kbPace = isKb ? workoutPaceStatus(yearWorkouts, yearGoalWorkouts, ctx.workouts, dayOfYear) : null;

  const combinedToday = toPU(ctx.pushups[dayKey(today)] ?? 0, ctx.kettlebell[dayKey(today)] ?? 0, ctx.factor);
  const combinedWeek = toPU(sumRange(ctx.pushups, weekStart, weekEnd), sumRange(ctx.kettlebell, weekStart, weekEnd), ctx.factor);
  const combinedYear = toPU(sumYear(ctx.pushups, year), sumYear(ctx.kettlebell, year), ctx.factor);
  const todayPu = ctx.pushups[dayKey(today)] ?? 0;
  const todayKb = ctx.kettlebell[dayKey(today)] ?? 0;
  const fmt = (n: number) => n.toLocaleString();

  const thisWeekStart = startOfWeek(today, { weekStartsOn: 1 });
  const workoutsThisWeek = Array.from({ length: 7 }, (_, i) => entries[dayKey(addDays(thisWeekStart, i))] ?? 0).filter((v) => v > 0).length;
  const stats = [
    isKb ? { label: "Workouts this week", value: `${workoutsThisWeek}` } : { label: "Most PU", value: fmt(maxDay) },
    isKb
      ? { label: "Avg. min/week", value: fmt(Math.round(perDay * 7)) }
      : { label: "Avg. daily", value: fmt(Math.round(perDay)) },
    { label: `${isKb ? fmt(yearlyGoal) + " min" : Math.round(yearlyGoal / 1000) + "k"} on`, value: goalDate ? format(goalDate, goalDate.getFullYear() === year ? "d. MMM" : "d. MMM yy") : "—" },
  ];

  if (teaser) {
    return (
      <div className="space-y-3">
        <div className={`${card} pt-5 pb-5`} data-testid={`daily-${d}`} data-swipe-zone>
          <div className="relative flex flex-col items-center text-center">
            <p className="text-sm text-muted-foreground font-medium">Today</p>
            <p className="text-5xl font-black text-muted-foreground">0</p>
            {lastWorkout && <LastWorkoutBlock indicator={lastWorkout} />}
          </div>
          <div className="flex items-center justify-center mt-5">
            <button onClick={teaser.onTap} aria-label={teaser.label} aria-disabled="true" className="opacity-50 grayscale">
              <ProgressRing progress={0} size={138} strokeWidth={7} enableAnimation={false} label={teaser.label} />
            </button>
          </div>
          <p className="text-sm text-muted-foreground text-center mt-4">{teaser.message}</p>
        </div>
        {["Weekly", "Yearly"].map((title) => (
          <div key={title} className={card} data-testid={`teaser-${title.toLowerCase()}`}>
            <h3 className="text-lg font-semibold px-[10px] mb-[6px]">{title}</h3>
            <div className="h-px mb-4 mx-[10px] bg-[#3b404f]" />
            <p className="text-sm text-muted-foreground text-center py-6">{teaser.message}</p>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Daily */}
      <DailyDisciplineCard
        hierarchy={hierarchy} disabled={!canEdit} d={d} todayCount={todayCount} dailyTarget={dailyTarget} progress={progress} step={kbStep(ctx.level, ctx.style)}
        onAdjust={(dir) => onAdjust(d, dir)}
        combined={showCombined && !hierarchy ? { total: combinedToday, pushups: todayPu, kbMin: todayKb } : undefined}
        stats={stats}
        lastWorkout={lastWorkout}
      />

      {hierarchy ? <><GroupActivity kettlebell /><ProductionCalendar selectedDate={selectedDate ?? today} onSelectedDateChange={onSelectedDateChange ?? (() => undefined)} getEntryForDate={date => entries[dayKey(date)] ?? 0} getDailyProgress={date => dailyTarget ? (entries[dayKey(date)] ?? 0)/dailyTarget*100 : 0} isLoaded headingClassName="hierarchy-card-heading" /></> : <>
      {/* Calendar strip */}
      <div className={card}>
        <h3 className="text-lg font-semibold px-[10px] mb-2">Calendar</h3>
        <div data-horizontal-scroll className="flex gap-2 overflow-x-auto scrollbar-hide px-[6px] pb-1" style={{ direction: "rtl" }}>
          {Array.from({ length: 21 }, (_, i) => subDays(today, i)).map((day) => {
            const c = entries[dayKey(day)] ?? 0;
            const pct = dailyTarget > 0 ? (c / dailyTarget) * 100 : 0;
            return (
              <div key={dayKey(day)} style={{ flex: "0 0 calc((100% - 16px) / 3)", direction: "ltr", background: c ? tierColor(pct) + (pct <= 100 ? "33" : "") : undefined }}
                className={`flex flex-col items-center rounded-xl py-2 ${isSameDay(day, today) ? "border-2 border-primary" : ""} ${c && pct <= 100 ? "text-[#0ABAB5]" : "text-foreground"} ${c && pct >= 101 && pct < 401 ? "tier-filled" : ""}`}>
                <span className="text-[10px] uppercase opacity-70">{format(day, "EEE")}</span>
                <span className="text-lg font-bold">{format(day, "d")}</span>
              </div>
            );
          })}
        </div>
      </div>

      </>}
      {/* Weekly */}
      <div className={hierarchy ? "hierarchy-card card-glass" : card}>
        <button onClick={() => setOpen(!open)} className="flex items-center justify-between w-full px-[10px] mb-[6px]">
          <h3 className={hierarchy ? "hierarchy-card-heading" : "text-lg font-semibold"}>{hierarchy ? "This week" : "Weekly"}</h3>{hierarchy && <span className="ml-auto mr-2 text-sm"><strong className="text-xl">{fmt(weekWorkouts)}</strong> / {ctx.workouts}</span>}
          {open ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
        </button>
        {!hierarchy && <>
        <div className="h-px mb-4 mx-[10px] bg-[#3b404f]" />
        <div data-horizontal-scroll className="flex gap-2 overflow-x-auto scrollbar-hide mb-4 px-[6px] py-[2px]">
          {weeks.map((w, i) => (
            <button key={dayKey(w)} onClick={() => setWeekIdx(i)} style={glassBtn}
              className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium ${i === weekIdx ? "text-primary" : "text-muted-foreground"}`}>
              {`CW ${format(w, "I")} · ${format(w, "MMM d")}`}
            </button>
          ))}
        </div>
        <div className="flex justify-between px-[10px] py-[10px]">
          <div><p className="font-black text-xl">{fmt(isKb ? weekWorkouts : weekTotal)}</p><p className="text-sm text-muted-foreground">{isKb ? <>{weekWorkouts === 1 ? "workout" : "workouts"} · {fmt(weekTotal)} min</> : <>{unit} logged</>}</p></div>
          <div className="text-right"><p className="font-bold text-xl">{isKb ? weekWorkoutPct : weekPct}%</p><p className="text-sm text-muted-foreground">{isKb ? `of ${ctx.workouts} ${ctx.workouts === 1 ? "workout" : "workouts"}` : `of ${fmt(weekTarget)} target`}</p></div>
        </div>
        </>}
        {hierarchy && <p className="text-xs text-muted-foreground">{workoutLabel(weekWorkouts)} · {fmt(weekTotal)} min</p>}
        <div className="flex items-end justify-between gap-1 h-28 mx-[10px] my-3">
          {weekDays.map((day) => {
            const c = entries[dayKey(day)] ?? 0;
            const pct = dailyTarget > 0 ? (c / dailyTarget) * 100 : 0;
            return (
              <div key={dayKey(day)} className="flex flex-col items-center flex-1 h-full">
                <DemoVerticalTierBar segments={buildSegments({ [d]: c }, ctx.factor)} pct={pct} heightPct={c ? Math.max(8, (c / maxBar) * 100) : 0} />
                {isKb && <WorkoutMarker count={c > 0 ? 1 : 0} cycle={dayKey(weekStart)} />}
                <span className={`text-[10px] mt-1 ${isSameDay(day, today) ? "text-primary font-bold" : "text-muted-foreground"}`}>{format(day, "EEE").charAt(0)}</span>
              </div>
            );
          })}
        </div>
{showCombined && !hierarchy && (
        <p className="text-xs text-muted-foreground px-[10px] pb-2">Total this week: <span className="font-bold text-foreground">{isKb ? workoutLabel(weekWorkouts) : `${fmt(combinedWeek)} PU`}</span></p>
        )}
        {open && weekDays.map((day) => (
          <div key={dayKey(day)} className="flex justify-between py-2 px-3 border-t border-[#575F78] first:border-t-0">
            <span className="text-sm text-muted-foreground">{format(day, "EEE d MMM")}</span>
            <span className="font-bold">{entries[dayKey(day)] || "—"}</span>
          </div>
        ))}
        {hierarchy && <div className="flex items-center justify-between text-xs text-muted-foreground"><button aria-label="Previous week" disabled={weekIdx<=0} onClick={()=>setWeekIdx(Math.max(0,weekIdx-1))}>‹ Previous</button><span>{format(weekStart,"MMM d")} – {format(weekEnd,"MMM d")}</span><button aria-label="Next week" disabled={weekIdx>=weeks.length-1} onClick={()=>setWeekIdx(Math.min(weeks.length-1,weekIdx+1))}>Next ›</button></div>}
      </div>

      {/* Yearly */}
      <div className={hierarchy ? "hierarchy-card card-glass" : card}>
        <div className="flex items-center justify-between px-[10px] mb-[6px]">
          <h3 className={hierarchy ? "hierarchy-card-heading" : "text-lg font-semibold"}>{hierarchy ? year : "Yearly"}</h3>
          {isKb && !hierarchy && (
            <div className="flex rounded-lg border border-[#3B404F] p-0.5 text-xs" role="group" aria-label="Period">
              {(["week", "year"] as const).map((p) => (
                <button key={p} onClick={() => setPeriod(p)} aria-pressed={period === p}
                  className={`px-2 py-1 rounded-md capitalize ${period === p ? "bg-[#0ABAB5]/15 text-[#0ABAB5]" : "text-muted-foreground"}`}>{p}</button>
              ))}
            </div>
          )}
        </div>
        {!hierarchy && <div className="h-px mb-4 mx-[10px] bg-[#3b404f]" />}
        {(() => {
          const pDone = !isKb || period === "year" ? total : period === "week" ? sumRange(entries, thisWeekStart, addDays(thisWeekStart, 6)) : todayCount;
          const pGoal = !isKb || period === "year" ? yearlyGoal : period === "week" ? kbT.weekly : kbT.daily;
          const pRem = Math.max(0, pGoal - pDone);
          const pWorkouts = countWorkouts(workoutEntries, period === "year" ? `${year}-01-01` : period === "week" ? dayKey(thisWeekStart) : dayKey(today), period === "year" ? `${year}-12-31` : period === "week" ? dayKey(addDays(thisWeekStart, 6)) : dayKey(today));
          const pGoalWorkouts = isKb ? projectedWorkoutCount(pGoal, kbT.daily) : 0;
          const pRemainingWorkouts = remainingWorkouts(pGoalWorkouts, pWorkouts);
          const v = (n: number) => isKb ? <>{fmt(n)} <span className="text-xs font-normal text-muted-foreground">min</span></> : fmt(n);
          const w = (n: number) => <>{fmt(n)} <span className="text-xs font-normal text-muted-foreground">{n === 1 ? "workout" : "workouts"}</span></>;
          if (hierarchy) return <div className="space-y-4"><p className="hierarchy-number"><span aria-label="Completed" className="text-4xl font-black text-primary">{fmt(pWorkouts)}</span><span className="text-xl text-muted-foreground"> / <span aria-label="Goal">{fmt(pGoalWorkouts)}</span></span></p><p className="text-xs text-muted-foreground">{workoutLabel(pWorkouts)} · {fmt(pDone)} min</p><PreviewTrack value={pWorkouts} target={pGoalWorkouts} /></div>;
          return (<>
            <div className={isKb ? "grid grid-cols-3 gap-3 mx-[10px] mb-4" : "flex gap-6 mx-[10px] mb-4"}>
              <div><p className="text-sm text-muted-foreground">Completed</p><p className={`font-black text-[#0ab8b2] text-xl ${isKb ? "whitespace-nowrap" : ""}`}>{isKb ? w(pWorkouts) : v(pDone)}</p>{isKb && <p className="text-xs text-muted-foreground whitespace-nowrap">{fmt(pDone)} min</p>}</div>
              <div><p className="text-sm text-muted-foreground">Remaining</p><p className={`text-xl font-bold ${isKb ? "whitespace-nowrap" : ""}`}>{isKb ? w(pRemainingWorkouts) : v(pRem)}</p></div>
              <div><p className="text-sm text-muted-foreground">Goal</p><p className={`text-xl font-bold ${isKb ? "whitespace-nowrap" : ""}`}>{isKb ? w(pGoalWorkouts) : v(pGoal)}</p></div>
            </div>
            <div className="mb-2 h-3 rounded-full overflow-hidden bg-[#3b404f] mx-[10px]">
              <div className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full" style={{ width: `${Math.min(100, pGoal ? (pDone / pGoal) * 100 : 0)}%` }} />
            </div>
          </>);
        })()}
        {isKb && !hierarchy && <p className="text-xs text-muted-foreground text-center mb-1">{ctx.workouts} workouts per week = <span className="font-bold text-foreground">{fmt(kbT.yearly)} min</span> = <span className="font-bold text-foreground">{formatHours(kbT.yearly)}</span> this year</p>}
        {!hierarchy && <p className="text-sm text-muted-foreground text-center">Day {dayOfYear} of {daysInYear}</p>}
        <div className={isKb ? "mt-4 rounded-xl shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] ring-1 ring-white/5 p-3 space-y-2 pt-[20px] pb-[20px] mx-[10px]" : "mt-4 rounded-xl ring-1 ring-white/5 p-3 mx-[10px] space-y-1 text-sm text-muted-foreground"}>
          {isKb ? (
            <>
              {kbPace && (
                <p className="text-sm font-medium text-left text-muted-foreground flex items-center gap-1.5">
                  <span
                    className="inline-block w-4 h-4 flex-shrink-0"
                    style={{
                      backgroundColor: "#00C3FF",
                      WebkitMaskImage: `url(${kbPace.status === "behind" ? megaphoneAsset.url : rocketAsset.url})`,
                      maskImage: `url(${kbPace.status === "behind" ? megaphoneAsset.url : rocketAsset.url})`,
                      WebkitMaskRepeat: "no-repeat",
                      maskRepeat: "no-repeat",
                      WebkitMaskPosition: "center",
                      maskPosition: "center",
                      WebkitMaskSize: "contain",
                      maskSize: "contain",
                    }}
                  />
                  {kbPace.status === "on" ? (
                    <span>
                      <span className="font-semibold text-foreground">±0</span> workouts on Target {ctx.workouts}/wk
                    </span>
                  ) : (
                    <span>
                      <span className="font-semibold text-foreground">{fmt(kbPace.diff)}</span>{" "}
                      {kbPace.diff === 1 ? "workout" : "workouts"} {kbPace.status === "ahead" ? "above" : "below"} Target {ctx.workouts}/wk
                    </span>
                  )}
                </p>
              )}
              <p className="text-sm text-muted-foreground text-left flex items-center gap-1.5">
                {kbGoalDate ? (
                  <>
                    <MultiColorTargetIcon className="w-4 h-4 flex-shrink-0" />
                    <span>
                      Hitting {fmt(yearGoalWorkouts)} workouts on{" "}
                      <span className="font-semibold text-foreground">{format(kbGoalDate, "MMMM d, yyyy")}</span>
                    </span>
                  </>
                ) : (
                  "Start logging workouts to see your goal date"
                )}
              </p>
            </>
          ) : (
            <>
              <p><span className="font-semibold text-slate-50">{fmt(Math.abs(total - expected))}</span> {unit} {below ? "below" : "above"} target</p>
              <p>{goalDate ? <>Hitting {fmt(yearlyGoal)} on <span className="font-semibold text-foreground">{format(goalDate, "MMMM d, yyyy")}</span></> : `Start logging ${unit} to see your goal date`}</p>
              {showCombined && <p>Combined: <span className="font-bold text-foreground">{fmt(combinedYear)} PU</span></p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DisciplinePanel;
