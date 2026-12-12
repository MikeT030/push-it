import { useMemo, useRef, useState } from "react";
import { addDays, addWeeks, differenceInDays, endOfWeek, format, isSameDay, startOfWeek, startOfYear, subDays } from "date-fns";
import { Minus, TrendingUp, ChevronDown, ChevronRight } from "lucide-react";
import ProgressRing from "@/components/ProgressRing";
import MultiColorTargetIcon from "@/components/MultiColorTargetIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  adjustEntry, buildSampleData, dayKey, formatHours, kbStep, kbTargets, projectGoalDate, sumRange, sumYear, toPU,
  DEFAULT_PU_DAILY_TARGET, DEFAULT_WORKOUTS_PER_WEEK, KB_LEVEL_MINUTES,
  type DemoEntries, type Discipline, type KbLevel, type KbStyle,
} from "@/lib/demoDisciplines";

const glassBtn: React.CSSProperties = {
  background: "radial-gradient(circle at 50% 55%, rgba(42,47,58,0.55) 0%, rgba(31,36,46,0.45) 60%, rgba(22,26,34,0.35) 100%)",
  backdropFilter: "blur(6px) saturate(1.2)",
  WebkitBackdropFilter: "blur(6px) saturate(1.2)",
  boxShadow: "inset 0 2px 4px rgba(0,0,0,0.55), inset 0 -1px 2px rgba(255,255,255,0.07), inset 0 0 0 1px rgba(255,255,255,0.06), 0 2px 6px rgba(0,0,0,0.3)",
};
const card = "bg-card/40 rounded-2xl border border-[#3B404F] p-[10px]";
const tierColor = (pct: number) => (pct > 400 ? "#FF8C00" : pct > 200 ? "#C029DE" : pct > 100 ? "#7036FF" : "#0ABAB5");

interface Ctx {
  pushups: DemoEntries; kettlebell: DemoEntries; factor: number; puTarget: number; level: KbLevel; style: KbStyle; workouts: number;
}

const DisciplinePanel = ({ d, ctx, onAdjust, weekIdx, setWeekIdx, weeks }: {
  d: Discipline; ctx: Ctx; onAdjust: (d: Discipline, dir: 1 | -1) => void;
  weekIdx: number; setWeekIdx: (i: number) => void; weeks: Date[];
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
  const todayCount = entries[dayKey(today)] ?? 0;
  const progress = dailyTarget > 0 ? (todayCount / dailyTarget) * 100 : 0;

  const weekStart = weeks[weekIdx];
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekTotal = sumRange(entries, weekStart, weekEnd);
  const weekTarget = isKb ? kbT.weekly : ctx.puTarget * 7;
  const weekPct = weekTarget > 0 ? Math.round((weekTotal / weekTarget) * 100) : 0;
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

  return (
    <div className="space-y-3">
      {/* Daily */}
      <div className={`${card} pt-5`} data-testid={`daily-${d}`}>
        <div className="flex flex-col items-center text-center">
          <p className="text-sm text-muted-foreground font-medium">Today</p>
          <p className="text-5xl font-black text-foreground">{todayCount}</p>
          {isKb && <p className="text-sm text-muted-foreground"><span className="font-bold text-foreground">{todayCount} / {dailyTarget}</span> min</p>}
          <span className="font-bold text-primary mt-1">{Math.round(progress)}%</span>
        </div>
        <div className="relative flex items-center justify-center mt-5">
          <button
            onClick={() => onAdjust(d, -1)} disabled={todayCount <= 0}
            aria-label={isKb ? `Remove ${kbStep(ctx.level, ctx.style)} minutes` : "Decrease"}
            className="absolute left-1/2 -translate-x-[calc(69px+1rem+22px+30px)] w-11 h-11 rounded-full flex items-center justify-center text-slate-100 disabled:opacity-40 active:scale-[0.98]"
            style={glassBtn}
          >
            <Minus className="w-5 h-5" />
          </button>
          <button onClick={() => onAdjust(d, 1)} aria-label={isKb ? "PUMP IT" : "PUSH IT"}>
            <ProgressRing progress={progress} size={138} strokeWidth={7} enableAnimation={false} enableOuterGlow label={isKb ? "Pump it" : "Push it"} />
          </button>
        </div>
        <p className="text-xs text-muted-foreground text-center mt-4">
          Total today: <span className="font-bold text-foreground">{fmt(combinedToday)} PU</span> ({fmt(todayPu)} push-ups + {todayKb} kb min)
        </p>
        <div className="flex gap-4 pt-4 mt-3 border-t border-[#3B404F] mx-[10px] pb-2 overflow-x-auto scrollbar-hide">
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
      </div>

      {/* Calendar strip */}
      <div className={card}>
        <h3 className="text-lg font-semibold px-[10px] mb-2">Calendar</h3>
        <div data-horizontal-scroll className="flex gap-2 overflow-x-auto scrollbar-hide px-[6px] pb-1" style={{ direction: "rtl" }}>
          {Array.from({ length: 21 }, (_, i) => subDays(today, i)).map((day) => {
            const c = entries[dayKey(day)] ?? 0;
            const pct = dailyTarget > 0 ? (c / dailyTarget) * 100 : 0;
            return (
              <div key={dayKey(day)} style={{ flex: "0 0 calc((100% - 16px) / 3)", direction: "ltr", background: c ? tierColor(pct) + (pct <= 100 ? "33" : "") : undefined }}
                className={`flex flex-col items-center rounded-xl py-2 ${isSameDay(day, today) ? "border-2 border-primary" : ""} ${c && pct <= 100 ? "text-[#0ABAB5]" : "text-foreground"}`}>
                <span className="text-[10px] uppercase opacity-70">{format(day, "EEE")}</span>
                <span className="text-lg font-bold">{format(day, "d")}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Weekly */}
      <div className={card}>
        <button onClick={() => setOpen(!open)} className="flex items-center justify-between w-full px-[10px] mb-[6px]">
          <h3 className="text-lg font-semibold">Weekly</h3>
          {open ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
        </button>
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
          <div><p className="font-black text-xl">{fmt(weekTotal)}</p><p className="text-sm text-muted-foreground">{unit} logged</p></div>
          <div className="text-right"><p className="font-bold text-xl">{weekPct}%</p><p className="text-sm text-muted-foreground">of {fmt(weekTarget)} target</p></div>
        </div>
        <div className="flex items-end justify-between gap-1 h-28 mx-[10px] my-3">
          {weekDays.map((day) => {
            const c = entries[dayKey(day)] ?? 0;
            const pct = dailyTarget > 0 ? (c / dailyTarget) * 100 : 0;
            return (
              <div key={dayKey(day)} className="flex flex-col items-center flex-1 h-full">
                <div className="relative flex-1 w-full flex items-end justify-center">
                  <div className="absolute inset-y-0 w-full max-w-[20px] rounded-full bg-white/5" />
                  <div className="relative w-full max-w-[20px] rounded-full transition-all duration-700"
                    style={{ height: c ? `${Math.max(8, (c / maxBar) * 100)}%` : "4px", background: c ? tierColor(pct) : "transparent" }} />
                </div>
                <span className={`text-[10px] mt-1 ${isSameDay(day, today) ? "text-primary font-bold" : "text-muted-foreground"}`}>{format(day, "EEE").charAt(0)}</span>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground px-[10px] pb-2">Total this week: <span className="font-bold text-foreground">{fmt(combinedWeek)} PU</span></p>
        {open && weekDays.map((day) => (
          <div key={dayKey(day)} className="flex justify-between py-2 px-3 border-t border-[#575F78] first:border-t-0">
            <span className="text-sm text-muted-foreground">{format(day, "EEE d MMM")}</span>
            <span className="font-bold">{entries[dayKey(day)] || "—"}</span>
          </div>
        ))}
      </div>

      {/* Yearly */}
      <div className={card}>
        <div className="flex items-center justify-between px-[10px] mb-[6px]">
          <h3 className="text-lg font-semibold">Yearly</h3>
          {isKb && (
            <div className="flex rounded-lg border border-[#3B404F] p-0.5 text-xs" role="group" aria-label="Period">
              {(["day", "week", "year"] as const).map((p) => (
                <button key={p} onClick={() => setPeriod(p)} aria-pressed={period === p}
                  className={`px-2 py-1 rounded-md capitalize ${period === p ? "bg-[#0ABAB5]/15 text-[#0ABAB5]" : "text-muted-foreground"}`}>{p}</button>
              ))}
            </div>
          )}
        </div>
        <div className="h-px mb-4 mx-[10px] bg-[#3b404f]" />
        {(() => {
          const pDone = !isKb || period === "year" ? total : period === "week" ? sumRange(entries, thisWeekStart, addDays(thisWeekStart, 6)) : todayCount;
          const pGoal = !isKb || period === "year" ? yearlyGoal : period === "week" ? kbT.weekly : kbT.daily;
          const pRem = Math.max(0, pGoal - pDone);
          const v = (n: number) => isKb ? <>{fmt(n)} <span className="text-xs font-normal text-muted-foreground">min · {formatHours(n)}</span></> : fmt(n);
          return (<>
            <div className="flex gap-6 mx-[10px] mb-4">
              <div><p className="text-sm text-muted-foreground">Completed</p><p className="font-black text-[#0ab8b2] text-xl">{v(pDone)}</p></div>
              <div><p className="text-sm text-muted-foreground">Remaining</p><p className="text-xl font-bold">{v(pRem)}</p></div>
              <div><p className="text-sm text-muted-foreground">Goal</p><p className="text-xl font-bold">{v(pGoal)}</p></div>
            </div>
            <div className="mb-2 h-3 rounded-full overflow-hidden bg-[#3b404f] mx-[10px]">
              <div className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full" style={{ width: `${Math.min(100, pGoal ? (pDone / pGoal) * 100 : 0)}%` }} />
            </div>
          </>);
        })()}
        {isKb && <p className="text-xs text-muted-foreground text-center mb-1">{ctx.workouts} workouts per week = <span className="font-bold text-foreground">{fmt(kbT.yearly)} min</span> = <span className="font-bold text-foreground">{formatHours(kbT.yearly)}</span> this year</p>}
        <p className="text-sm text-muted-foreground text-center">Day {dayOfYear} of {daysInYear}</p>
        <div className="mt-4 rounded-xl ring-1 ring-white/5 p-3 mx-[10px] space-y-1 text-sm text-muted-foreground">
          <p><span className="font-semibold text-slate-50">{fmt(Math.abs(total - expected))}</span> {unit} {below ? "below" : "above"} target</p>
          <p>{goalDate ? <>Hitting {fmt(yearlyGoal)} on <span className="font-semibold text-foreground">{format(goalDate, "MMMM d, yyyy")}</span></> : `Start logging ${unit} to see your goal date`}</p>
          <p>Combined: <span className="font-bold text-foreground">{fmt(combinedYear)} PU</span></p>
        </div>
      </div>
    </div>
  );
};

const DemoDisciplines = ({ factor, onFactorChange }: { factor: number; onFactorChange: (value: number) => void }) => {
  const [pushups, setPushups] = useState<DemoEntries>({});
  const [kettlebell, setKettlebell] = useState<DemoEntries>({});
  const [level, setLevel] = useState<KbLevel>("beginner");
  const [style, setStyle] = useState<KbStyle>("circuit");
  const [workouts, setWorkouts] = useState(DEFAULT_WORKOUTS_PER_WEEK);
  const [puTarget, setPuTarget] = useState(DEFAULT_PU_DAILY_TARGET);
  const [tab, setTab] = useState<Discipline>("pushups");
  const [drag, setDrag] = useState(0);
  const touch = useRef<{ x: number; y: number; locked: boolean | null; skip: boolean } | null>(null);
  const width = useRef(1);

  const weeks = useMemo(() => {
    const out: Date[] = [];
    const now = startOfWeek(new Date(), { weekStartsOn: 1 });
    for (let w = startOfWeek(startOfYear(new Date()), { weekStartsOn: 1 }); w <= now; w = addWeeks(w, 1)) out.push(w);
    return out;
  }, []);
  const [weekIdx, setWeekIdx] = useState(weeks.length - 1);

  const onAdjust = (d: Discipline, dir: 1 | -1) => {
    const k = dayKey(new Date());
    const set = d === "pushups" ? setPushups : setKettlebell;
    const step = kbStep(level, style);
    set((prev) => ({ ...prev, [k]: adjustEntry(d, prev[k] ?? 0, dir, step) }));
    if (d === "kettlebell" && dir === 1) toast.success(`+${step} kettlebell minutes recorded (+${step * factor} PU)`);
  };

  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    width.current = e.currentTarget.clientWidth || 1;
    const skip = !!(e.target as HTMLElement).closest("[data-horizontal-scroll], input");
    touch.current = { x: t.clientX, y: t.clientY, locked: null, skip };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const s = touch.current;
    if (!s || s.skip) return;
    const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
    if (s.locked === null && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) s.locked = Math.abs(dx) >= 2 * Math.abs(dy);
    if (s.locked) {
      const atEdge = (tab === "pushups" && dx > 0) || (tab === "kettlebell" && dx < 0);
      setDrag(atEdge ? dx / 4 : dx);
    }
  };
  const onTouchEnd = () => {
    const s = touch.current;
    if (s?.locked && Math.abs(drag) > width.current * 0.2) setTab(drag < 0 ? "kettlebell" : "pushups");
    setDrag(0);
    touch.current = null;
  };

  const ctx: Ctx = { pushups, kettlebell, factor, puTarget, level, style, workouts };
  const offset = tab === "pushups" ? 0 : -50;
  const num = (v: string, min: number) => Math.max(min, parseInt(v) || min);

  return (
    <div className="space-y-3">
      <div className={`${card} space-y-3`}>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1 bg-[#0ABAB5]/10 border-[#0ABAB5] text-[#0ABAB5]"
            onClick={() => { const s = buildSampleData(new Date(), level, workouts); setPushups(s.pushups); setKettlebell(s.kettlebell); setWeekIdx(weeks.length - 1); }}>
            Load sample data
          </Button>
          <Button variant="outline" className="flex-1 border-[#3B404F] bg-transparent" onClick={() => { setPushups({}); setKettlebell({}); }}>
            Reset demo data
          </Button>
        </div>
        {([
          { label: "Level", value: level, set: (v: string) => setLevel(v as KbLevel), opts: (Object.keys(KB_LEVEL_MINUTES) as KbLevel[]).map((l) => ({ v: l, t: `${l[0].toUpperCase()}${l.slice(1)} · ${KB_LEVEL_MINUTES[l]}` })) },
          { label: "Training style", value: style, set: (v: string) => setStyle(v as KbStyle), opts: [{ v: "circuit", t: "Circuit +6" }, { v: "sets", t: `Sets +${kbStep(level, "sets")}` }] },
          { label: "Workouts / week", value: String(workouts), set: (v: string) => setWorkouts(Number(v)), opts: [{ v: "2", t: "2" }, { v: "3", t: "3" }] },
        ]).map((g) => (
          <div key={g.label}>
            <p className="text-[11px] text-muted-foreground mb-1">{g.label}</p>
            <div className="flex gap-1" role="group" aria-label={g.label}>
              {g.opts.map((o) => (
                <button key={o.v} onClick={() => g.set(o.v)} aria-pressed={g.value === o.v}
                  className={`flex-1 rounded-lg border py-1.5 text-xs ${g.value === o.v ? "border-[#0ABAB5] bg-[#0ABAB5]/10 text-[#0ABAB5]" : "border-[#3B404F] text-muted-foreground"}`}>{o.t}</button>
              ))}
            </div>
          </div>
        ))}
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "PU per kettlebell minute", v: factor, set: onFactorChange, min: 1 },
            { label: "PU target / day", v: puTarget, set: setPuTarget, min: 1 },
          ].map((f) => (
            <label key={f.label} className="text-[11px] text-muted-foreground">
              {f.label}
              <Input type="number" inputMode="numeric" value={f.v} min={f.min} aria-label={f.label}
                onChange={(e) => f.set(num(e.target.value, f.min))} className="mt-1 h-9 rounded-lg" />
            </label>
          ))}
        </div>
      </div>

      <h3 className="text-foreground text-xl font-medium">{format(new Date(), "EEEE, d. MMMM")}</h3>

      <div role="tablist" className="relative grid grid-cols-2 rounded-xl border border-[#3B404F] p-1">
        <div className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg border border-[#0ABAB5] bg-[#0ABAB5]/15 transition-transform duration-300"
          style={{ transform: `translateX(${tab === "pushups" ? 0 : 100}%)` }} />
        {(["pushups", "kettlebell"] as Discipline[]).map((d) => (
          <button key={d} role="tab" aria-selected={tab === d} onClick={() => setTab(d)}
            className={`relative z-10 py-2 text-sm font-semibold transition-colors ${tab === d ? "text-[#0ABAB5]" : "text-muted-foreground"}`}>
            {d === "pushups" ? "Push-ups" : "Kettlebell"}
          </button>
        ))}
      </div>

      <div className="overflow-hidden" style={{ touchAction: "pan-y" }} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
        <div className="flex w-[200%] items-start"
          style={{ transform: `translateX(calc(${offset}% + ${drag / 2}px))`, transition: drag ? "none" : "transform 320ms cubic-bezier(0.22,1,0.36,1)" }}>
          {(["pushups", "kettlebell"] as Discipline[]).map((d) => (
            <div key={d} className="w-1/2 px-[1px]" aria-hidden={tab !== d}>
              <DisciplinePanel d={d} ctx={ctx} onAdjust={onAdjust} weekIdx={weekIdx} setWeekIdx={setWeekIdx} weeks={weeks} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DemoDisciplines;
