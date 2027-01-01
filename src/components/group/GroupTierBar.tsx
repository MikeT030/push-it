import WorkoutMarker from "@/components/kettlebell/WorkoutMarker";
import { countWorkouts } from "@/lib/workouts";
import { format } from "date-fns";
import { DEFAULT_MINUTE_FACTOR } from "@/lib/kettlebell";
import { useEffect, useState, type ReactNode } from "react";
import BarFlame from "@/components/BarFlame";
import PillFlame from "@/components/PillFlame";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";
import {
  buildSegments, segmentTooltip, DEMO_DISCIPLINES, gapMask, segmentBoundaries, sweepColors, tierColor, tierGradient, visibleTierDots, type DemoSegment,
} from "@/lib/demoDisciplineConfig";

const ICONS: Record<string, string> = { kettlebell: kettleBellAsset.url };

const useGrow = (key: string) => {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(false);
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setOn(true)); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [key]);
  return on;
};

const Marker = ({ disciplineId }: { disciplineId: string }) => {
  const icon = DEMO_DISCIPLINES.find((d) => d.id === disciplineId)?.icon;
  return icon ? (
    <span className="flex items-center justify-center w-3.5 h-3.5 rounded-full bg-background border border-white/40">
      <img src={ICONS[icon]} alt={disciplineId} className="w-2.5 h-2.5 brightness-0 invert" />
    </span>
  ) : null;
};
const Dot = ({ outer, inner }: { outer: string; inner: string }) => (
  <span className="block w-2 h-2 rounded-full" style={{ background: inner, boxShadow: `0 0 0 1.5px ${outer}` }} />
);

const BarRoot = ({ tooltip, className, children }: { tooltip?: string; className: string; children: ReactNode }) =>
  tooltip ? (
    <Popover>
      <PopoverTrigger asChild><button type="button" aria-label={tooltip} data-testid="group-tier-bar" className={`${className} text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40 rounded-full`}>{children}</button></PopoverTrigger>
      <PopoverContent side="top" className="w-auto px-3 py-1.5 text-xs bg-popover text-popover-foreground border-border">{tooltip}</PopoverContent>
    </Popover>
  ) : <div data-testid="group-tier-bar" className={className}>{children}</div>;

/** Vertical group bar: tier bands by height, discipline gaps + icons, sweep and flame. */
export const GroupVerticalTierBar = ({ segments, pct, heightPct, label, tooltip }: { segments: DemoSegment[]; pct: number; heightPct: number; label?: string; tooltip?: string }) => {
  const grow = useGrow(`${pct}-${heightPct}-${segments.map((s) => s.pu).join(",")}`);
  const sweep = sweepColors(pct);
  const mask = gapMask(segments, "to top");
  const icons = segmentBoundaries(segments);
  const empty = segments.length === 0 || pct <= 0;
  return (
    <BarRoot tooltip={tooltip} className="relative flex-1 w-full flex items-end justify-center">
        <div className="absolute inset-y-0 w-full max-w-[20px] rounded-full bg-white/5" />
        {!empty && (
          <div className="relative w-full max-w-[20px] transition-[height] duration-[1600ms] ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ height: grow ? `${heightPct}%` : "0%" }}>
            {label && <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-[3px] text-[9px] font-bold text-foreground whitespace-nowrap">{label}</span>}
            <div className="absolute inset-0 rounded-full overflow-hidden" style={{ maskImage: mask, WebkitMaskImage: mask }}>
              <div className="absolute inset-0" style={{ background: pct >= 101 ? tierGradient(pct, "to top") : tierColor(pct) }} />
              {sweep && <div className="absolute inset-0 transition-opacity duration-700 delay-[1400ms]" style={{ opacity: grow ? 0.55 : 0, background: `linear-gradient(to top, ${sweep.from}, ${sweep.to})` }} />}
            </div>
            {visibleTierDots(pct, segments).map((d) => <span key={d.pos} className="absolute left-1/2 -translate-x-1/2 translate-y-1/2" style={{ bottom: `${d.pos}%` }}><Dot {...d} /></span>)}
            {icons.map((b) => <span key={b.pos} className="absolute left-1/2 -translate-x-1/2 translate-y-1/2 z-10" style={{ bottom: `${b.pos}%` }}><Marker disciplineId={b.disciplineId} /></span>)}
            {pct >= 401 && <span className="absolute left-1/2 -translate-x-1/2 bottom-full pointer-events-none"><BarFlame orientation="vertical" size={26} /></span>}
          </div>
        )}
    </BarRoot>
  );
};

/** Horizontal group bar for member rows, revealed with a clip-path sweep like the live Daily card. */
export const GroupHorizontalTierBar = ({ segments, pct, label, tooltip }: { segments: DemoSegment[]; pct: number; label: string; tooltip?: string }) => {
  const grow = useGrow(`${pct}-${segments.map((s) => s.pu).join(",")}`);
  const width = Math.min(100, pct);
  const sweep = sweepColors(pct);
  const mask = gapMask(segments, "to right");
  const clip = grow ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)";
  return (
    <BarRoot tooltip={tooltip} className="flex-1 relative h-2 rounded-full bg-white/5 mr-2">
        <div className="absolute inset-y-0 left-0" style={{ width: `${width}%`, clipPath: clip, WebkitClipPath: clip, transition: "clip-path 1600ms cubic-bezier(0.16,1,0.3,1), -webkit-clip-path 1600ms cubic-bezier(0.16,1,0.3,1)" }}>
          <div className="absolute inset-0 rounded-full overflow-hidden" style={{ maskImage: mask, WebkitMaskImage: mask }}>
            <div className="absolute inset-0" style={{ background: pct >= 101 ? tierGradient(pct, "to right") : tierColor(pct) }} />
            {sweep && <div className="absolute inset-0 transition-opacity duration-700 delay-[1400ms]" style={{ opacity: grow ? 0.55 : 0, background: `linear-gradient(to right, ${sweep.from}, ${sweep.to})` }} />}
          </div>
          {visibleTierDots(pct, segments).map((d) => <span key={d.pos} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${d.pos}%` }}><Dot {...d} /></span>)}
          {segmentBoundaries(segments).map((b) => <span key={b.pos} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10" style={{ left: `${b.pos}%` }}><Marker disciplineId={b.disciplineId} /></span>)}
        </div>
        <div className="absolute top-1/2 flex items-center justify-center rounded-full bg-background border-2 min-w-[44px] h-[22px] px-1.5 pointer-events-none" style={{ left: `${width}%`, transform: "translate(-50%,-50%)", borderColor: tierColor(pct) }}>
          {pct >= 401 && <span className="absolute inset-0 flex items-center justify-center"><PillFlame width={44} height={22} /></span>}
          <span className="relative text-[11px] font-bold leading-none text-foreground">{label}</span>
        </div>
    </BarRoot>
  );
};

/** Same segmented treatment as the admin demo, but driven only by live group entries. */
export const GroupWeeklyBars = ({ days, dailyTarget, training }: {
  days: { date: Date; count: number; isToday: boolean; isBeforeYearStart: boolean }[];
  dailyTarget: number; training: import("@/lib/wePush").GroupTraining;
}) => {
  const max = Math.max(dailyTarget, ...days.map(d => d.count), 1);
  return <div className="flex items-end justify-between gap-1 h-28 mb-4 pt-3">
    {days.map(day => {
      const key = format(day.date, "yyyy-MM-dd");
      const pu = training.pushups.filter(e => e.date === key).reduce((s,e)=>s+e.count,0);
      const kb = training.kettlebell.filter(e => e.date === key).reduce((s,e)=>s+e.minutes,0);
      const segments = training.mode === "combined" ? buildSegments({ pushups: pu, kettlebell: kb }, DEFAULT_MINUTE_FACTOR) : buildSegments({ kettlebell: kb }, DEFAULT_MINUTE_FACTOR);
      return <div key={key} className="flex flex-col items-center flex-1 h-full">
        <GroupVerticalTierBar segments={segments} pct={dailyTarget > 0 ? day.count/dailyTarget*100 : 0}
          heightPct={day.count ? Math.max(8,day.count/max*100) : 0} label={day.count ? day.count.toLocaleString() : undefined}
          tooltip={training.mode === "combined" && day.count ? segmentTooltip(segments, DEFAULT_MINUTE_FACTOR) : day.count ? `${day.count.toLocaleString()} min` : undefined}/>
        {training.mode === "kettlebell" && <WorkoutMarker count={countWorkouts(training.kettlebell, key, key)} cycle={days.map(d => format(d.date, "yyyy-MM-dd")).join(",")} />}
        <span className={`text-[10px] mt-1 ${day.isToday ? "text-primary font-bold" : "text-muted-foreground"}`}>{format(day.date, "EEE").charAt(0)}</span>
      </div>;
    })}
  </div>;
};
