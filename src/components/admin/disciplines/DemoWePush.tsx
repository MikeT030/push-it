import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, addWeeks, differenceInDays, eachDayOfInterval, format, isSameDay, startOfWeek, startOfYear } from "date-fns";
import { ChevronDown, ChevronRight, Flame, List, TrendingUp, Trophy } from "lucide-react";
import LeaderboardPodium from "@/components/LeaderboardPodium";
import MultiColorTargetIcon from "@/components/MultiColorTargetIcon";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { getAvatarById } from "@/data/avatars";
import defaultAvatarList from "@/assets/default-avatar-list.svg";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";
import { dayKey, formatHours } from "@/lib/demoDisciplines";
import {
  buildDemoGroupSample, currentStreak, DEMO_GROUP_MEMBERS, emptyDemoGroupData, groupTarget,
  memberTarget, modeTotal, nonKettlebellMembers, rankDemoMembers,
  type DemoGroupData, type DemoRankingRow, type WePushMode, type WePushPeriod,
} from "@/lib/demoWePush";

const card = "bg-card/40 rounded-2xl border border-[#3B404F] px-[10px] pt-[10px] pb-[12px] mb-[10px]";
const glassBtn: React.CSSProperties = {
  background: "radial-gradient(circle at 50% 55%, rgba(42,47,58,0.55) 0%, rgba(31,36,46,0.45) 60%, rgba(22,26,34,0.35) 100%)",
  backdropFilter: "blur(6px) saturate(1.2)",
  WebkitBackdropFilter: "blur(6px) saturate(1.2)",
  boxShadow: "inset 0 2px 4px rgba(0,0,0,0.55), inset 0 -1px 2px rgba(255,255,255,0.07), inset 0 0 0 1px rgba(255,255,255,0.06), 0 2px 6px rgba(0,0,0,0.3), 0 6px 14px rgba(0,0,0,0.25)",
};
const modes: WePushMode[] = ["pushups", "combined", "kettlebell"];
const modeLabel = (mode: WePushMode) => mode === "pushups" ? "Push-ups" : mode === "kettlebell" ? "Kettlebell" : "Combined";
const unitLabel = (mode: WePushMode) => mode === "kettlebell" ? "Minutes" : "Push-Ups";
const fmt = (value: number) => Math.round(value).toLocaleString();

const toPodiumUsers = (rows: DemoRankingRow[], data: DemoGroupData, mode: WePushMode, factor: number, today: Date) => rows.map((row) => ({
  user_id: row.member.id,
  display_name: row.member.name,
  avatar_url: row.member.avatar,
  total_pushups: row.total,
  yearly_goal: memberTarget(row.member, mode, "year", factor),
  progress_percent: row.targetPercent,
  days_logged: row.days,
  streak: currentStreak(data[row.member.id]?.pushups ?? {}, today),
  avg_pushups: row.average,
  split_line: mode === "combined" ? `${fmt(row.pushups)} PU + ${fmt(row.kettlebell)} min` : undefined,
  has_kettlebell: mode !== "pushups" && row.kettlebell > 0,
  goal_badge: mode === "kettlebell" ? `${Math.round(row.targetPercent)}%` : undefined,
  average_label: mode === "kettlebell" ? "Avg. min" : "Avg. PU",
}));

const DemoList = ({ rows, data, mode, factor, today }: { rows: DemoRankingRow[]; data: DemoGroupData; mode: WePushMode; factor: number; today: Date }) => (
  <div className="bg-card/40 rounded-t-2xl overflow-hidden animate-slide-up">
    {toPodiumUsers(rows, data, mode, factor, today).map((user, index) => {
      const avatar = getAvatarById(user.avatar_url);
      return (
        <div key={user.user_id} className={`flex items-center gap-3 p-4 ${index < rows.length - 1 ? "border-b border-[#3A404F]" : ""}`}>
          <span className="text-sm font-bold text-muted-foreground w-5 text-center">{index + 1}</span>
          <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0" style={{ background: "linear-gradient(135deg, #BEE7FD, #ECF5FF)" }}>
            {avatar ? <img src={avatar.src} alt={user.display_name} className="w-full h-full object-cover" /> : <img src={defaultAvatarList} alt="" className="w-5 h-5" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate flex items-center gap-1">
              {user.display_name}
              {user.has_kettlebell && <img src={kettleBellAsset.url} alt="Kettlebell" className="w-3 h-3 brightness-0 invert" />}
            </p>
            <p className="text-xs text-foreground flex items-center gap-0.5"><Flame className="w-3 h-3 text-[#FF2C2C]" fill="#FF2C2C" /><span className="font-bold">{user.streak}d</span> streak</p>
            <p className="text-xs text-foreground"><span className="font-bold text-primary">Ø</span> <span className="font-bold">{fmt(user.avg_pushups)}</span> {user.average_label}</p>
          </div>
          <div className="rounded-full px-1.5 py-[2px] border border-white/60 text-[10px] font-bold text-white">
            {user.goal_badge ?? `${Math.round(user.yearly_goal / 1000)}K`}
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-foreground">{fmt(user.total_pushups)}</p>
            {user.split_line && <p className="text-[9px] text-muted-foreground whitespace-nowrap">{user.split_line}</p>}
          </div>
        </div>
      );
    })}
  </div>
);

const Legend = () => (
  <div className="flex items-center justify-center gap-4 text-[10px] text-muted-foreground mb-3">
    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#7036FF]" />Push-ups</span>
    <span className="flex items-center gap-1.5"><img src={kettleBellAsset.url} alt="" className="w-3 h-3 brightness-0 invert" /><span className="w-2 h-2 rounded-full bg-[#0ABAB5]" />Kettlebell</span>
  </div>
);

const StackedMemberBar = ({ name, pushups, kettlebell, total, target, mode, factor }: { name: string; pushups: number; kettlebell: number; total: number; target: number; mode: WePushMode; factor: number }) => {
  const pct = target ? Math.min(100, (total / target) * 100) : 0;
  const puValue = mode === "kettlebell" ? 0 : mode === "combined" ? pushups : total;
  const kbValue = mode === "combined" ? kettlebell * factor : 0;
  const puShare = total ? (puValue / total) * 100 : 0;
  const kbShare = total ? (kbValue / total) * 100 : 0;
  return (
    <div className="py-3 px-3 flex items-center gap-3">
      <span className="text-sm text-foreground truncate w-16 shrink-0">{name}</span>
      <div className="flex-1 relative h-2 rounded-full bg-white/5 mr-2">
        <div className="absolute inset-y-0 left-0 flex overflow-hidden rounded-full" style={{ width: `${pct}%` }}>
          {puValue > 0 && <div style={{ width: `${puShare}%`, background: mode === "pushups" ? "linear-gradient(90deg,#7036FF,#C029DE)" : "#7036FF" }} />}
          {kbValue > 0 && <div className="bg-[#0ABAB5]" style={{ width: `${kbShare}%` }} />}
          {mode === "kettlebell" && <div className="w-full bg-[#0ABAB5]" />}
        </div>
        <div className="absolute top-1/2 flex items-center justify-center rounded-full bg-background border-2 border-[#0ABAB5] min-w-[44px] h-[22px] px-1.5 pointer-events-none" style={{ left: `${pct}%`, transform: "translate(-50%,-50%)" }}>
          <span className="text-[11px] font-bold leading-none text-white">{fmt(total)}</span>
        </div>
      </div>
      <span className="w-5 shrink-0 flex justify-center">{kettlebell > 0 && mode !== "pushups" && <img src={kettleBellAsset.url} alt="" className="w-4 h-4 brightness-0 invert" />}</span>
    </div>
  );
};

const DailyDemo = ({ data, mode, factor, today, selectedDate, setSelectedDate, days, open }: { data: DemoGroupData; mode: WePushMode; factor: number; today: Date; selectedDate: Date; setSelectedDate: (date: Date) => void; days: Date[]; open: boolean }) => {
  const [expanded, setExpanded] = useState(false);
  const dayScroll = useRef<HTMLDivElement>(null);
  const key = dayKey(selectedDate);
  useEffect(() => {
    const container = dayScroll.current;
    const selected = container?.querySelector<HTMLElement>(`[data-day-key="${key}"]`);
    if (container && selected && container.clientWidth > 0) container.scrollTo({ left: selected.offsetLeft - container.clientWidth / 2 + selected.clientWidth / 2, behavior: "smooth" });
  }, [key, open]);
  const contributions = DEMO_GROUP_MEMBERS.map((member) => {
    const pushups = data[member.id]?.pushups[key] ?? 0;
    const kettlebell = data[member.id]?.kettlebell[key] ?? 0;
    return { member, pushups, kettlebell, total: modeTotal(pushups, kettlebell, mode, factor) };
  }).filter((row) => row.total > 0).sort((a, b) => b.total - a.total);
  const total = contributions.reduce((sum, row) => sum + row.total, 0);
  const target = groupTarget(DEMO_GROUP_MEMBERS, mode, "day", factor);
  const percentage = target ? Math.round((total / target) * 100) : 0;
  return (
    <Collapsible open={expanded} onOpenChange={setExpanded}>
      <div className={card}>
        <CollapsibleTrigger asChild><button className="flex items-center justify-between w-full mb-[6px] px-[10px]"><h2 className="text-lg font-semibold">Daily We Push</h2>{expanded ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}</button></CollapsibleTrigger>
        <div className="h-px mb-4 mx-[10px] bg-[#3b404f]" />
        <div ref={dayScroll} data-horizontal-scroll className="flex gap-2 overflow-x-auto mb-4 scrollbar-hide -mx-2 px-2 py-[2px]">
          {days.map((day) => <button key={dayKey(day)} data-day-key={dayKey(day)} onClick={() => { setSelectedDate(day); setExpanded(true); }} style={glassBtn} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${isSameDay(day, selectedDate) ? "text-primary" : "text-muted-foreground"}`}>{format(day, "EEE, MMM d")}{isSameDay(day, today) && " · Today"}</button>)}
        </div>
        {mode === "combined" && <Legend />}
        <button className="flex items-center justify-between w-full p-[10px] mb-4 text-left" onClick={() => setExpanded(!expanded)}>
          <div><p className="font-black text-xl">{fmt(total)}</p><p className="text-sm text-muted-foreground">{unitLabel(mode)}</p></div>
          <div className="text-right"><p className="font-bold text-xl">{percentage}%</p><p className="text-sm text-muted-foreground">of {fmt(target)} target</p></div>
        </button>
        <div className="px-[10px]"><div className="h-2 rounded-full mb-4 bg-white/5 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-[#0ABAB5] to-[#7036FF]" style={{ width: `${Math.min(100, percentage)}%` }} /></div></div>
        <CollapsibleContent>
          {contributions.length ? contributions.map((row, index) => <div key={row.member.id}><StackedMemberBar name={row.member.name} pushups={row.pushups} kettlebell={row.kettlebell} total={row.total} target={memberTarget(row.member, mode, "day", factor)} mode={mode} factor={factor} />{index < contributions.length - 1 && <div className="h-px mx-3 bg-[#575F78]" />}</div>) : <p className="text-sm text-muted-foreground text-center py-2">No activity logged for this day</p>}
          <p className="text-xs text-muted-foreground text-center mt-3">Based on {DEMO_GROUP_MEMBERS.length} demo members</p>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
};

const WeeklyDemo = ({ data, mode, factor, today, selectedDate, setSelectedDate, weeks, open }: { data: DemoGroupData; mode: WePushMode; factor: number; today: Date; selectedDate: Date; setSelectedDate: (date: Date) => void; weeks: Date[]; open: boolean }) => {
  const [expanded, setExpanded] = useState(false);
  const weekScroll = useRef<HTMLDivElement>(null);
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekKey = dayKey(weekStart);
  useEffect(() => {
    const container = weekScroll.current;
    const selected = container?.querySelector<HTMLElement>(`[data-week-key="${weekKey}"]`);
    if (container && selected && container.clientWidth > 0) container.scrollTo({ left: selected.offsetLeft - container.clientWidth / 2 + selected.clientWidth / 2, behavior: "smooth" });
  }, [weekKey, open]);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const values = days.map((day) => {
    const key = dayKey(day);
    const pushups = DEMO_GROUP_MEMBERS.reduce((sum, member) => sum + (data[member.id]?.pushups[key] ?? 0), 0);
    const kettlebell = DEMO_GROUP_MEMBERS.reduce((sum, member) => sum + (data[member.id]?.kettlebell[key] ?? 0), 0);
    return { day, pushups, kettlebell, total: modeTotal(pushups, kettlebell, mode, factor) };
  });
  const total = values.reduce((sum, row) => sum + row.total, 0);
  const target = groupTarget(DEMO_GROUP_MEMBERS, mode, "week", factor);
  const percentage = target ? Math.round((total / target) * 100) : 0;
  const dailyTarget = groupTarget(DEMO_GROUP_MEMBERS, mode, "day", factor);
  const max = Math.max(dailyTarget, ...values.map((v) => v.total), 1);
  return (
    <Collapsible open={expanded} onOpenChange={setExpanded}>
      <div className={card}>
        <CollapsibleTrigger asChild><button className="flex items-center justify-between w-full mb-[6px] px-[10px]"><h2 className="text-lg font-semibold">Weekly We Push</h2>{expanded ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}</button></CollapsibleTrigger>
        <div className="h-px mb-4 mx-[10px] bg-[#3b404f]" />
        <div ref={weekScroll} data-horizontal-scroll className="flex gap-2 overflow-x-auto mb-4 scrollbar-hide -mx-2 px-2 py-[2px]">
          {weeks.map((week) => <button key={dayKey(week)} data-week-key={dayKey(week)} onClick={() => { setSelectedDate(week > today ? today : week); setExpanded(true); }} style={glassBtn} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${isSameDay(week, weekStart) ? "text-primary" : "text-muted-foreground"}`}>CW {format(week, "I")} · {format(week, "MMM d")}</button>)}
        </div>
        {mode === "combined" && <Legend />}
        <button className="flex items-center justify-between w-full p-3 mb-2 text-left" onClick={() => setExpanded(!expanded)}><div><p className="font-black text-xl">{fmt(total)}</p><p className="text-sm text-muted-foreground">{unitLabel(mode)}</p></div><div className="text-right"><p className="font-bold text-xl">{percentage}%</p><p className="text-sm text-muted-foreground">of {fmt(target)} target</p></div></button>
        <div className="flex items-end justify-between gap-1 h-32 mb-4 pt-5 mx-[10px]">
          {values.map((value) => {
            const height = value.total ? Math.max(8, (value.total / max) * 100) : 0;
            const pu = mode === "kettlebell" ? 0 : mode === "combined" ? value.pushups : value.total;
            const kb = mode === "combined" ? value.kettlebell * factor : 0;
            return (
              <div key={dayKey(value.day)} className="flex flex-col items-center flex-1 h-full">
                <div className="relative flex-1 w-full flex items-end justify-center">
                  <div className="absolute inset-y-0 w-full max-w-[20px] rounded-full bg-white/5" />
                  {value.total > 0 && (
                    <>
                      <span className="absolute left-1/2 -translate-x-1/2 text-[9px] font-bold text-foreground whitespace-nowrap" style={{ bottom: `calc(${height}% + 3px)` }}>{fmt(value.total)}</span>
                      <div className="relative w-full max-w-[20px] rounded-full overflow-hidden flex flex-col justify-end" style={{ height: `${height}%` }}>
                        {kb > 0 && <div className="w-full bg-[#0ABAB5]" style={{ height: `${(kb / value.total) * 100}%` }} />}
                        {(pu > 0 || mode === "kettlebell") && <div className="w-full" style={{ height: `${mode === "kettlebell" ? 100 : (pu / value.total) * 100}%`, background: mode === "kettlebell" ? "#0ABAB5" : "linear-gradient(0deg,#7036FF,#C029DE)" }} />}
                      </div>
                    </>
                  )}
                </div>
                <span className={`text-[10px] mt-1 ${isSameDay(value.day, today) ? "text-primary font-bold" : "text-muted-foreground"}`}>{format(value.day, "EEE").charAt(0)}</span>
              </div>
            );
          })}
        </div>
        <CollapsibleContent><div>{values.map((value, index) => <div key={dayKey(value.day)}><div className="flex items-center justify-between py-2 px-3"><span className={`text-sm ${isSameDay(value.day, today) ? "text-primary" : "text-muted-foreground"}`}>{format(value.day, "EEE d MMM")}</span><span className="font-bold">{value.total ? fmt(value.total) : "—"}</span></div>{index < values.length - 1 && <div className="h-px mx-3 bg-[#575F78]" />}</div>)}</div><p className="text-xs text-muted-foreground text-center mt-3">Demo activity only · no live group data</p></CollapsibleContent>
      </div>
    </Collapsible>
  );
};

const GoalDemo = ({ rows, mode, factor, year }: { rows: DemoRankingRow[]; mode: WePushMode; factor: number; year: number }) => {
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const goal = groupTarget(DEMO_GROUP_MEMBERS, mode, "year", factor);
  const average = DEMO_GROUP_MEMBERS.reduce((sum, member) => {
    const row = rows.find((r) => r.member.id === member.id);
    return sum + (row?.targetPercent ?? 0);
  }, 0) / DEMO_GROUP_MEMBERS.length;
  const value = (n: number, emphasize = false) => <p className={`${emphasize ? "font-black text-[#0ab8b2]" : "font-bold text-foreground"} text-xl`}>{fmt(n)}{mode === "kettlebell" && <span className="block text-[10px] font-normal text-muted-foreground">min · {formatHours(n)}</span>}</p>;
  return <div className={card}><div className="mb-[6px] px-[10px]"><h2 className="text-lg font-semibold">We Push Goal {year}</h2></div><div className="h-px mb-4 mx-[10px] bg-[#3b404f]" /><div className="flex items-start justify-between gap-4 mx-[10px] mt-2"><div><p className="text-sm text-muted-foreground">Completed</p>{value(total, true)}</div><div><p className="text-sm text-muted-foreground">Remaining</p>{value(Math.max(0, goal - total))}</div><div><p className="text-sm text-muted-foreground">Goal</p>{value(goal)}</div></div><div className="mt-4 h-3 rounded-full overflow-hidden bg-[#3b404f] mx-[10px]"><div className="h-full rounded-full bg-[#7036FF] transition-all duration-700" style={{ width: `${Math.min(100, average)}%` }} /></div><div className="flex items-center justify-center gap-2 mt-2"><span className="w-2 h-2 rounded-full bg-[#7036FF]" /><p className="text-sm text-muted-foreground">Average progress {average.toFixed(1)}%</p></div></div>;
};

const DemoWePush = ({ factor, open = true }: { factor: number; open?: boolean }) => {
  const today = useMemo(() => new Date(), []);
  const [data, setData] = useState<DemoGroupData>(() => emptyDemoGroupData());
  const [mode, setMode] = useState<WePushMode>("combined");
  const [period, setPeriod] = useState<WePushPeriod>("week");
  const [view, setView] = useState<"podium" | "list">("podium");
  const [selectedDate, setSelectedDate] = useState(today);
  const [drag, setDrag] = useState(0);
  const touch = useRef<{ x: number; y: number; locked: boolean | null; skip: boolean } | null>(null);
  const width = useRef(1);
  const days = useMemo(() => eachDayOfInterval({ start: startOfYear(today), end: today }), [today]);
  const weeks = useMemo(() => {
    const result: Date[] = [];
    for (let week = startOfWeek(startOfYear(today), { weekStartsOn: 1 }); week <= today; week = addWeeks(week, 1)) result.push(week);
    return result;
  }, [today]);
  const rankings = useMemo(() => Object.fromEntries(modes.map((m) => [m, rankDemoMembers(DEMO_GROUP_MEMBERS, data, m, period, today, factor)])) as Record<WePushMode, DemoRankingRow[]>, [data, period, today, factor]);
  const yearRows = rankingsFor("year");
  function rankingsFor(p: WePushPeriod) { return rankDemoMembers(DEMO_GROUP_MEMBERS, data, mode, p, today, factor); }
  const rows = rankings[mode];
  const yearTotal = yearRows.reduce((sum, row) => sum + row.total, 0);
  const daysElapsed = differenceInDays(today, startOfYear(today)) + 1;
  const averageProgress = yearRows.length ? yearRows.reduce((sum, row) => sum + row.targetPercent, 0) / yearRows.length : 0;
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const workoutsThisWeek = DEMO_GROUP_MEMBERS.reduce((sum, member) => sum + days.filter((day) => day >= weekStart && (data[member.id]?.kettlebell[dayKey(day)] ?? 0) > 0).length, 0);
  const avgMinWeek = Math.round(yearTotal / Math.max(1, daysElapsed / 7));
  const inactiveKb = nonKettlebellMembers(DEMO_GROUP_MEMBERS, data, period, today);
  const modeIndex = modes.indexOf(mode);

  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    width.current = e.currentTarget.clientWidth || 1;
    touch.current = { x: t.clientX, y: t.clientY, locked: null, skip: !!(e.target as HTMLElement).closest("[data-horizontal-scroll]") };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const start = touch.current;
    if (!start || start.skip) return;
    const dx = e.touches[0].clientX - start.x;
    const dy = e.touches[0].clientY - start.y;
    if (start.locked === null && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) start.locked = Math.abs(dx) >= 2 * Math.abs(dy);
    if (start.locked) setDrag(((modeIndex === 0 && dx > 0) || (modeIndex === 2 && dx < 0)) ? dx / 4 : dx);
  };
  const onTouchEnd = () => {
    const start = touch.current;
    if (start?.locked && Math.abs(drag) > width.current * 0.2) setMode(modes[Math.max(0, Math.min(2, modeIndex + (drag < 0 ? 1 : -1)))]);
    setDrag(0);
    touch.current = null;
  };

  return (
    <div>
      <div className={`${card} space-y-3`}>
        <div className="flex gap-2"><Button variant="outline" className="flex-1 bg-[#0ABAB5]/10 border-[#0ABAB5] text-[#0ABAB5]" onClick={() => { setData(buildDemoGroupSample(today)); setSelectedDate(today); }}>Load sample data</Button><Button variant="outline" className="flex-1 border-[#3B404F] bg-transparent" onClick={() => setData(emptyDemoGroupData())}>Reset demo data</Button></div>
        <p className="text-xs text-muted-foreground">Uses <span className="font-bold text-foreground">{factor} PU</span> per kettlebell minute from Demo – Disciplines.</p>
      </div>
      <h3 className="text-foreground text-xl font-medium mb-4">Leaderboard &amp; Stats</h3>
      <div role="tablist" aria-label="Demo discipline" className="relative grid grid-cols-3 rounded-xl border border-[#3B404F] p-1 mb-4">
        <div className="absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-lg border border-[#0ABAB5] bg-[#0ABAB5]/15 transition-transform duration-300" style={{ transform: `translateX(${modeIndex * 100}%)` }} />
        {modes.map((m) => <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`relative z-10 min-w-0 whitespace-nowrap py-2 px-1 text-xs sm:text-sm font-semibold ${mode === m ? "text-[#0ABAB5]" : "text-muted-foreground"}`}>{modeLabel(m)}</button>)}
      </div>
      <div className="flex gap-1 rounded-full p-1 mb-5 px-[4px]">{(["year", "week", "month"] as WePushPeriod[]).map((p) => <button key={p} onClick={() => setPeriod(p)} className={`flex-1 py-2 px-2 rounded-full text-sm font-medium border capitalize ${period === p ? "bg-[#0ABAB5]/10 border-[#0ABAB5] text-[#0ABAB5]" : "text-muted-foreground border-[#3B404F]"}`}>{p}</button>)}</div>
      <div className="flex justify-center mb-3"><button onClick={() => setView(view === "podium" ? "list" : "podium")} className="p-2.5 rounded-xl border border-[#D9D9D9]" aria-label="Toggle leaderboard view">{view === "podium" ? <List className="w-5 h-5 text-[#D9D9D9]" /> : <Trophy className="w-5 h-5 text-[#D9D9D9]" />}</button></div>
      <div data-testid="demo-wepush-swipe" className="overflow-hidden" style={{ touchAction: "pan-y" }} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
        <div className="flex w-[300%] items-start" style={{ transform: `translateX(calc(${-modeIndex * (100 / 3)}% + ${drag / 3}px))`, transition: drag ? "none" : "transform 320ms cubic-bezier(0.22,1,0.36,1)" }}>
          {modes.map((m) => <div key={m} className="w-1/3 px-[1px]" aria-hidden={mode !== m}>{rankings[m].length ? view === "podium" ? <LeaderboardPodium users={toPodiumUsers(rankings[m], data, m, factor, today)} /> : <DemoList rows={rankings[m]} data={data} mode={m} factor={factor} today={today} /> : <div className="p-6 text-center text-muted-foreground">No data for this period yet.</div>}{m === "kettlebell" && inactiveKb.length > 0 && <p className="text-xs text-muted-foreground text-center py-3">Not training kettlebell yet: {inactiveKb.join(", ")}</p>}</div>)}
        </div>
      </div>
      <div className="bg-card/40 rounded-b-2xl px-4 animate-slide-up mb-3">
        <div className="flex gap-6 overflow-x-auto py-6 border-t border-[#575F78] scrollbar-hide">
          {mode === "kettlebell" ? <>
            <div className="flex-shrink-0 min-w-[90px]"><TrendingUp className="w-5 h-5 text-primary mb-1" /><p className="text-xs text-muted-foreground">Total min</p><p className="text-xl font-black">{fmt(yearTotal)}</p></div>
            <div className="flex-shrink-0 min-w-[100px]"><span className="text-xl font-bold text-primary">Ø</span><p className="text-xs text-muted-foreground">Avg. min/week</p><p className="text-xl font-black">{fmt(avgMinWeek)}</p></div>
            <div className="flex-shrink-0 min-w-[110px]"><img src={kettleBellAsset.url} alt="" className="w-5 h-5 brightness-0 invert mb-1" /><p className="text-xs text-muted-foreground">Workouts this week</p><p className="text-xl font-black">{workoutsThisWeek}</p></div>
          </> : <>
            <div className="flex-shrink-0 min-w-[90px]"><TrendingUp className="w-5 h-5 text-[#d291df] mb-1" /><p className="text-xs text-muted-foreground">Total PU</p><p className="text-xl font-black">{fmt(yearTotal)}</p></div>
            <div className="flex-shrink-0 min-w-[100px]"><span className="text-xl font-bold text-primary">Ø</span><p className="text-xs text-muted-foreground">Avg. PU/day</p><p className="text-xl font-black">{fmt(yearTotal / daysElapsed)}</p></div>
            <div className="flex-shrink-0 min-w-[100px]"><MultiColorTargetIcon size={20} /><p className="text-xs text-muted-foreground">Avg. prog.</p><p className="text-xl font-black">{Math.round(averageProgress)}<span className="text-sm font-medium text-muted-foreground">%</span></p></div>
          </>}
        </div>
      </div>
      <DailyDemo data={data} mode={mode} factor={factor} today={today} selectedDate={selectedDate} setSelectedDate={setSelectedDate} days={days} open={open} />
      <WeeklyDemo data={data} mode={mode} factor={factor} today={today} selectedDate={selectedDate} setSelectedDate={setSelectedDate} weeks={weeks} open={open} />
      <GoalDemo rows={yearRows} mode={mode} factor={factor} year={today.getFullYear()} />
    </div>
  );
};

export default DemoWePush;
