import { useRef, useState } from "react";
import { addDays, addWeeks, format, isSameDay, isFuture, startOfWeek } from "date-fns";
import { Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";
import { useKettlebellDemoStore, dayKey, type KettlebellDemoStore } from "@/hooks/useKettlebellDemoStore";
import { combinedPU, formatBreakdown, percentOf, weeklyTarget } from "@/lib/kettlebellDemo";

const roundBtnStyle: React.CSSProperties = {
  background: "radial-gradient(circle at 50% 55%, rgba(42,47,58,0.55) 0%, rgba(31,36,46,0.45) 60%, rgba(22,26,34,0.35) 100%)",
  backdropFilter: "blur(6px) saturate(1.2)",
  WebkitBackdropFilter: "blur(6px) saturate(1.2)",
  boxShadow: "inset 0 2px 4px rgba(0,0,0,0.55), inset 0 -1px 2px rgba(255,255,255,0.07), inset 0 0 0 1px rgba(255,255,255,0.06), 0 2px 6px rgba(0,0,0,0.3), 0 6px 14px rgba(0,0,0,0.25)",
};
const PURPLE = "linear-gradient(to top, #7036FF, #C029DE)";
const TEAL = "#0ABAB5";

const Settings = ({ s }: { s: KettlebellDemoStore }) => (
  <div className="card-glass rounded-2xl p-4 space-y-3">
    <label className="block text-sm text-muted-foreground">
      Kettlebell conversion factor
      <Input type="number" min={1} value={s.factor} onChange={(e) => s.setFactor(Math.max(0, Number(e.target.value) || 0))} className="mt-1" />
    </label>
    <label className="block text-sm text-muted-foreground">
      Daily target
      <Input type="number" min={1} value={s.dailyTarget} onChange={(e) => s.setDailyTarget(Math.max(0, Number(e.target.value) || 0))} className="mt-1" />
    </label>
    <div className="flex gap-2">
      <Button variant="outline" className="flex-1" onClick={s.loadSampleWeek}>Load sample week</Button>
      <Button variant="outline" className="flex-1" onClick={s.reset}>Reset demo data</Button>
    </div>
  </div>
);

const Daily = ({ s }: { s: KettlebellDemoStore }) => {
  const today = new Date();
  const d = s.days[dayKey(today)];
  const total = combinedPU(d, s.factor);
  const progress = percentOf(total, s.dailyTarget);
  const pressTimer = useRef<number | null>(null);
  const longPressed = useRef(false);

  const addRound = () => {
    s.adjust(today, "rounds", 1);
    toast({ title: `1 kettlebell round recorded (+${s.factor} PU)` });
  };
  const removeRound = () => {
    if ((d?.rounds ?? 0) <= 0) return;
    s.adjust(today, "rounds", -1);
    toast({ title: `1 kettlebell round removed (−${s.factor} PU)` });
  };
  const startPress = () => {
    longPressed.current = false;
    pressTimer.current = window.setTimeout(() => { longPressed.current = true; removeRound(); }, 550);
  };
  const endPress = () => { if (pressTimer.current) window.clearTimeout(pressTimer.current); };

  const pu = d?.pushUps ?? 0;
  const rounds = d?.rounds ?? 0;
  const bigBtn = "w-[69px] h-[69px] rounded-full flex items-center justify-center active:scale-[0.97] transition-transform";
  const bigBtnStyle: React.CSSProperties = { background: PURPLE, boxShadow: "0 4px 14px rgba(112,54,255,0.35), inset 0 1px 2px rgba(255,255,255,0.2)" };
  const minusBtn = "w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-30";

  return (
    <div className="card-glass rounded-2xl p-5">
      <p className="text-sm text-muted-foreground text-center">Today</p>
      <div className="grid grid-cols-3 items-end mt-2 gap-2">
        <div className="text-center">
          <p className="text-2xl font-black text-foreground">{pu.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">Push-ups</p>
        </div>
        <div className="text-center">
          <p className="text-4xl font-black text-foreground">{total.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">Total PU</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-black text-foreground">{rounds.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">Rounds</p>
        </div>
      </div>
      <p className="text-center text-sm font-bold mt-1" style={{ color: TEAL }}>{progress}%</p>
      <div className="grid grid-cols-2 mt-4 gap-4">
        <div className="flex flex-col items-center gap-3">
          <button aria-label="PUSH IT" className={bigBtn} style={bigBtnStyle}
            onClick={() => { s.adjust(today, "pushUps", 10); toast({ title: "10 push-ups recorded" }); }}>
            <span className="text-[11px] font-black text-white tracking-wide">PUSH IT</span>
          </button>
          <button aria-label="Decrease" disabled={pu <= 0} onClick={() => s.adjust(today, "pushUps", -10)} className={minusBtn} style={roundBtnStyle}>
            <Minus className="w-4 h-4 text-slate-100" />
          </button>
        </div>
        <div className="flex flex-col items-center gap-3">
          <button aria-label="+1 Round" className={bigBtn} style={bigBtnStyle}
            onClick={() => { if (!longPressed.current) addRound(); }}
            onPointerDown={startPress} onPointerUp={endPress} onPointerLeave={endPress}>
            <img src={kettleBellAsset.url} alt="" className="w-7 h-7" style={{ filter: "brightness(0) invert(1)" }} />
          </button>
          <button aria-label="Remove round" onClick={removeRound} disabled={rounds <= 0} className={minusBtn} style={roundBtnStyle}>
            <Minus className="w-4 h-4 text-slate-100" />
          </button>
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground mt-4">
        of <span className="font-bold">{s.dailyTarget} PU</span> target · 1 round = <span className="font-bold">{s.factor} PU</span>
      </p>
    </div>
  );
};

const Weekly = ({ s }: { s: KettlebellDemoStore }) => {
  const [offset, setOffset] = useState(0);
  const thisMon = startOfWeek(new Date(), { weekStartsOn: 1 });
  const monday = addWeeks(thisMon, offset);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const rows = week.map((date) => {
    const d = s.days[dayKey(date)];
    return { date, d, pu: d?.pushUps ?? 0, kb: (d?.rounds ?? 0) * s.factor, total: combinedPU(d, s.factor) };
  });
  const total = rows.reduce((a, r) => a + r.total, 0);
  const target = weeklyTarget(s.dailyTarget);
  const max = Math.max(s.dailyTarget, ...rows.map((r) => r.total), 1);

  return (
    <div className="card-glass rounded-2xl p-5">
      <div className="flex gap-2 overflow-x-auto mb-4">
        {[-2, -1, 0].map((o) => (
          <button key={o} onClick={() => setOffset(o)}
            className={`px-3 py-1 rounded-full text-xs border whitespace-nowrap ${o === offset ? "border-[#0ABAB5] bg-[#0ABAB5]/15 text-[#0ABAB5]" : "border-[#3B404F] text-muted-foreground"}`}>
            {o === 0 ? "This week" : format(addWeeks(thisMon, o), "MMM d")}
          </button>
        ))}
      </div>
      <p className="text-2xl text-foreground"><span className="font-black">{total.toLocaleString()} PU</span> logged</p>
      <p className="text-sm text-muted-foreground"><span className="font-bold">{percentOf(total, target)}%</span> of <span className="font-bold">{target.toLocaleString()}</span> target</p>

      <div className="flex items-end justify-between h-40 mt-6 gap-2">
        {rows.map((r) => (
          <div key={dayKey(r.date)} className="flex-1 flex flex-col items-center justify-end h-full">
            {r.total > 0 && <span className="text-[10px] font-bold text-foreground mb-1">{r.total}</span>}
            <div className="w-full max-w-[32px] flex flex-col justify-end rounded-md overflow-hidden" style={{ height: `${(r.total / max) * 100}%` }}>
              {r.kb > 0 && <div style={{ height: `${(r.kb / r.total) * 100}%`, background: TEAL }} />}
              {r.pu > 0 && <div style={{ height: `${(r.pu / r.total) * 100}%`, background: PURPLE }} />}
            </div>
            <span className="text-[10px] text-muted-foreground mt-1">{format(r.date, "EEEEE")}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-4 justify-center mt-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: PURPLE }} />Push-ups</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: TEAL }} />Kettlebell</span>
      </div>

      <div className="mt-4">
        {rows.filter((r) => !isFuture(r.date) || isSameDay(r.date, new Date())).slice().reverse().map((r) => (
          <div key={dayKey(r.date)} className="flex justify-between items-center py-2 border-b border-[#575F78]/40 last:border-0">
            <div>
              <p className="text-sm text-foreground">{format(r.date, "EEE, MMM d")}</p>
              <p className="text-xs text-muted-foreground">{formatBreakdown(r.d)}</p>
            </div>
            <p className="text-sm text-foreground"><span className="font-bold">{r.total} PU</span></p>
          </div>
        ))}
      </div>
    </div>
  );
};

const KettlebellDemoSection = () => {
  const s = useKettlebellDemoStore();
  return (
    <div className="space-y-4">
      <Settings s={s} />
      <h3 className="text-base text-foreground font-semibold">Demo Daily – Kettlebell</h3>
      <Daily s={s} />
      <h3 className="text-base text-foreground font-semibold">Demo Weekly – Kettlebell</h3>
      <Weekly s={s} />
    </div>
  );
};

export default KettlebellDemoSection;
