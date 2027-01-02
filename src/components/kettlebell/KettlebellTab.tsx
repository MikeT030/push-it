import { useMemo, useState } from "react";
import { addDays, addWeeks, startOfWeek, startOfYear } from "date-fns";
import { toast } from "sonner";
import DisciplinePanel, { card, type Ctx } from "@/components/kettlebell/DisciplinePanel";
import { usePushUpData } from "@/hooks/usePushUpData";
import { useKettlebellData } from "@/hooks/useKettlebellData";
import { useCalendarYear } from "@/hooks/useCalendarYear";
import {
  adjustEntry, dayKey, kbStep, lastWorkoutIndicator, DEFAULT_MINUTE_FACTOR, KB_LEVEL_MINUTES,
  type DemoEntries, type Discipline, type KbLevel, type KbStyle,
} from "@/lib/kettlebell";
import { teaserButtonLabel, teaserMessage } from "@/lib/kettlebellFlag";

/** Live Kettlebell tab on You Push. "teaser" shows the preview only and never reads or writes kettlebell data. */
const KettlebellTab = ({ access, liveFrom, hierarchy = false }: { access: "teaser" | "full"; liveFrom: string | null; hierarchy?: boolean }) => {
  const full = access === "full";
  const year = useCalendarYear();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const { getEntryForDate, dailyTarget, canEditDate } = usePushUpData();
  const { entries, settings, lastWorkout, setMinutes, updateSettings, isLoading, isError } = useKettlebellData(full);
  const indicator = lastWorkoutIndicator(lastWorkout, new Date(), !full);
  const factor = DEFAULT_MINUTE_FACTOR;

  const weeks = useMemo(() => {
    const out: Date[] = [];
    const now = startOfWeek(new Date(), { weekStartsOn: 1 });
    for (let w = startOfWeek(startOfYear(new Date(year, 0, 1)), { weekStartsOn: 1 }); w <= now; w = addWeeks(w, 1)) out.push(w);
    return out;
  }, [year]);
  const [weekIdx, setWeekIdx] = useState(weeks.length - 1);
  const safeWeekIdx = Math.min(weekIdx, weeks.length - 1);

  // Push-ups are only read here, for the combined lines.
  const pushups = useMemo(() => {
    const map: DemoEntries = {};
    if (!full) return map;
    const today = new Date();
    for (let d = weeks[0]; d <= today; d = addDays(d, 1)) {
      const c = getEntryForDate(d);
      if (c) map[dayKey(d)] = c;
    }
    return map;
  }, [full, weeks, getEntryForDate]);

  const ctx: Ctx = {
    pushups, kettlebell: entries, factor, puTarget: dailyTarget,
    level: settings.level, style: settings.style, workouts: settings.workouts,
  };

  const onAdjust = (_d: Discipline, dir: 1 | -1) => {
    if (!full) return;
    const k = dayKey(hierarchy ? selectedDate : new Date());
    const step = kbStep(settings.level, settings.style);
    const next = adjustEntry("kettlebell", entries[k] ?? 0, dir, step);
    setMinutes(k, next);
    if (dir === 1) toast.success(`+${step} kettlebell minutes recorded (+${step * factor} PU)`);
  };

  if (!full) {
    const message = teaserMessage(liveFrom);
    return (
      <DisciplinePanel hierarchy={hierarchy} selectedDate={selectedDate} onSelectedDateChange={setSelectedDate} canEdit={!hierarchy || canEditDate(selectedDate)}
        d="kettlebell" ctx={ctx} onAdjust={onAdjust} weekIdx={safeWeekIdx} setWeekIdx={setWeekIdx} weeks={weeks} showCombined={false}
        teaser={{ label: teaserButtonLabel(liveFrom), message, onTap: () => toast(message) }}
        lastWorkout={indicator}
      />
    );
  }

  if (isLoading) {
    return <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }
  if (isError) {
    return <p className={`${card} text-sm text-muted-foreground text-center py-6`}>Kettlebell data could not be loaded. Please try again.</p>;
  }

  const groups = [
    { label: "Level", value: settings.level, set: (v: string) => updateSettings({ level: v as KbLevel }),
      opts: (Object.keys(KB_LEVEL_MINUTES) as KbLevel[]).map((l) => ({ v: l as string, t: `${l[0].toUpperCase()}${l.slice(1)} · ${KB_LEVEL_MINUTES[l]}` })) },
    { label: "Training style", value: settings.style, set: (v: string) => updateSettings({ style: v as KbStyle }),
      opts: [{ v: "circuit", t: "Circuit +6" }, { v: "sets", t: `Sets +${kbStep(settings.level, "sets")}` }] },
    { label: "Workouts / week", value: String(settings.workouts), set: (v: string) => updateSettings({ workouts: Number(v) }),
      opts: [{ v: "2", t: "2" }, { v: "3", t: "3" }] },
  ];

  return (
    <div className="space-y-3">
      <DisciplinePanel hierarchy={hierarchy} selectedDate={selectedDate} onSelectedDateChange={setSelectedDate} canEdit={!hierarchy || canEditDate(selectedDate)} d="kettlebell" ctx={ctx} onAdjust={onAdjust} weekIdx={safeWeekIdx} setWeekIdx={setWeekIdx} weeks={weeks} lastWorkout={indicator} />
      <div className={`${card} space-y-3`} data-testid="kettlebell-settings">
        <h3 className="text-lg font-semibold px-[10px]">Kettlebell settings</h3>
        {groups.map((g) => (
          <div key={g.label} className="px-[10px]">
            <p className="text-[11px] text-muted-foreground mb-1">{g.label}</p>
            <div className="flex gap-1" role="group" aria-label={g.label}>
              {g.opts.map((o) => (
                <button key={o.v} onClick={() => g.set(o.v)} aria-pressed={g.value === o.v}
                  className={`flex-1 rounded-lg border py-1.5 text-xs ${g.value === o.v ? "border-[#0ABAB5] bg-[#0ABAB5]/10 text-[#0ABAB5]" : "border-[#3B404F] text-muted-foreground"}`}>{o.t}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default KettlebellTab;
