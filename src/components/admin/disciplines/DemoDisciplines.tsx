import { useMemo, useRef, useState } from "react";
import { addDays, addWeeks, differenceInDays, endOfWeek, format, isSameDay, startOfWeek, startOfYear, subDays } from "date-fns";
import { Minus, TrendingUp, ChevronDown, ChevronRight } from "lucide-react";
import ProgressRing from "@/components/ProgressRing";
import MultiColorTargetIcon from "@/components/MultiColorTargetIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import DisciplinePanel, { card, type Ctx } from "@/components/kettlebell/DisciplinePanel";
import {
  adjustEntry, buildSampleData, dayKey, formatHours, kbStep, kbTargets, projectGoalDate, sumRange, sumYear, toPU,
  DEFAULT_PU_DAILY_TARGET, DEFAULT_WORKOUTS_PER_WEEK, KB_LEVEL_MINUTES,
  type DemoEntries, type Discipline, type KbLevel, type KbStyle,
} from "@/lib/demoDisciplines";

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
