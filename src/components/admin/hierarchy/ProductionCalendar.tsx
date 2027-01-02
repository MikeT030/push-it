import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, format, isFuture, isSameDay, isSameMonth, isToday, startOfDay, startOfMonth, subDays, subMonths } from "date-fns";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useCounterActivities } from "@/hooks/useCounterActivities";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";

interface ProductionCalendarProps {
  selectedDate: Date;
  onSelectedDateChange: (date: Date) => void;
  getEntryForDate: (date: Date) => number;
  getDailyProgress: (date: Date) => number;
  isLoaded: boolean;
  headingClassName?: string;
}

const MonthButton = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => <button
  onClick={onClick}
  aria-label={label}
  className="relative w-10 h-10 rounded-full flex items-center justify-center text-slate-100 transition-all duration-150 ease-out active:translate-y-[1px] active:scale-[0.98] overflow-hidden"
  style={{
    background: 'var(--glass-btn-bg, radial-gradient(circle at 50% 55%, rgba(42,47,58,0.55) 0%, rgba(31,36,46,0.45) 60%, rgba(22,26,34,0.35) 100%))',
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
>
  <span className="pointer-events-none absolute inset-x-[18%] top-[10%] h-[8%] rounded-full opacity-30" style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 100%)', filter: 'blur(3px)' }} />
  {children}
</button>;

/** The production DailySection calendar, presented as a standalone read-only card. */
export default function ProductionCalendar({ selectedDate, onSelectedDateChange, getEntryForDate, getDailyProgress, isLoaded, headingClassName }: ProductionCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState<Date>(new Date());
  const miniScrollRef = useRef<HTMLDivElement>(null);
  const { hasCounterActivity } = useCounterActivities();

  const miniDays = useMemo(() => {
    const today = new Date();
    const days: Date[] = [];
    for (let i = 364; i >= 0; i--) days.push(subDays(today, i));
    return days;
  }, []);

  const scrollMiniToDate = (date: Date, smooth = true) => {
    const el = miniScrollRef.current;
    if (!el) return;
    const idx = miniDays.findIndex((d) => isSameDay(d, date));
    if (idx < 0) return;
    const child = el.children[idx] as HTMLElement | undefined;
    if (!child) return;
    const target = isToday(date)
      ? el.scrollWidth - el.clientWidth - 4
      : child.offsetLeft + child.offsetWidth / 2 - el.clientWidth / 2 - 4;
    el.scrollTo({ left: target, behavior: smooth ? "smooth" : "auto" });
  };

  useEffect(() => {
    if (miniScrollRef.current) miniScrollRef.current.scrollLeft = miniScrollRef.current.scrollWidth - 4;
  }, [isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    scrollMiniToDate(selectedDate);
  }, [selectedDate, isLoaded]);

  useEffect(() => {
    if (!isLoaded || isCalendarOpen) return;
    onSelectedDateChange(new Date());
    requestAnimationFrame(() => {
      if (miniScrollRef.current) miniScrollRef.current.scrollLeft = miniScrollRef.current.scrollWidth - 4;
    });
  }, [isCalendarOpen, isLoaded]);

  useEffect(() => {
    const el = miniScrollRef.current;
    if (!el) return;
    const updateVisibleMonth = () => {
      if (el.clientWidth <= 0) return;
      const children = Array.from(el.children) as HTMLElement[];
      if (!children.length) return;
      const centerX = el.scrollLeft + el.clientWidth / 2;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < children.length; i++) {
        const c = children[i];
        const mid = c.offsetLeft + c.offsetWidth / 2;
        const d = Math.abs(mid - centerX);
        if (d < bestDist) { bestDist = d; bestIdx = i; }
      }
      const day = miniDays[bestIdx];
      if (day) {
        setVisibleMonth((prev) => isSameMonth(prev, day) ? prev : day);
        setCurrentMonth((prev) => isSameMonth(prev, day) ? prev : day);
      }
    };
    updateVisibleMonth();
    el.addEventListener("scroll", updateVisibleMonth, { passive: true });
    return () => el.removeEventListener("scroll", updateVisibleMonth);
  }, [miniDays, isLoaded]);

  // A production discipline can mount while hidden. Centre once it has a real width.
  useEffect(() => {
    const el = miniScrollRef.current;
    if (!el || !isLoaded) return;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth <= 0) return;
      scrollMiniToDate(selectedDate, false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [isLoaded, selectedDate]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const firstDayOfWeek = (monthStart.getDay() + 6) % 7;
    const prevMonthEnd = endOfMonth(subMonths(currentMonth, 1));
    const prevDays: Date[] = [];
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(prevMonthEnd);
      d.setDate(prevMonthEnd.getDate() - i);
      prevDays.push(d);
    }
    const currentDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const totalSoFar = prevDays.length + currentDays.length;
    const remaining = totalSoFar % 7 === 0 ? 0 : 7 - totalSoFar % 7;
    const nextMonthStart = startOfMonth(addMonths(currentMonth, 1));
    const nextDays: Date[] = [];
    for (let i = 0; i < remaining; i++) {
      const d = new Date(nextMonthStart);
      d.setDate(nextMonthStart.getDate() + i);
      nextDays.push(d);
    }
    return [...prevDays, ...currentDays, ...nextDays];
  }, [currentMonth]);

  const weekDays = ["M", "T", "W", "T", "F", "S", "S"];
  if (!isLoaded) return null;

  return <div className="card-glass rounded-2xl border border-[#3B404F] overflow-hidden animate-slide-up">
    <button onClick={() => setIsCalendarOpen((v) => !v)} className="w-full p-3 py-8 transition-all duration-300 ease-out hover:opacity-90 px-4 mb-0 pb-[24px] pt-6" aria-label="Toggle calendar">
      <div className="flex items-center justify-between px-1 mb-[6px] pl-[10px] pr-[10px]">
        <h2 className={`text-lg text-foreground font-semibold ${headingClassName ?? ""}`}>Calendar</h2>
        {isCalendarOpen ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
      </div>
      <div aria-hidden="true" className="h-px mb-[16px]" />
      <p className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2 pl-[10px] pr-[10px]">{format(visibleMonth, "MMMM yyyy")}</p>
      <div ref={miniScrollRef} onClick={(e) => e.stopPropagation()} className="flex gap-2 overflow-x-auto scrollbar-hide snap-x snap-mandatory pt-[4px] pb-[4px] ml-[8px] mr-[12px] px-[6px]">
        {miniDays.map((day) => {
          const isSelected = isSameDay(day, selectedDate), isTodayDate = isToday(day);
          const dayProgress = getDailyProgress(day), dayCount = getEntryForDate(day), hasEntry = dayCount > 0;
          let bg = "", textColor = "text-foreground", outline = "";
          if (hasEntry) {
            if (dayProgress >= 400) { bg = "bg-[#FF8C00]"; textColor = "text-black"; }
            else if (dayProgress >= 300) { bg = "bg-[#FF2C2C]"; textColor = "text-white"; }
            else if (dayProgress >= 200) { bg = "bg-[#C029DE]"; textColor = "text-white"; }
            else if (dayProgress >= 100) { bg = "bg-[#7036FF]"; textColor = "text-white"; }
            else { bg = "bg-[#0ABAB5]/20"; textColor = "text-[#0ABAB5]"; }
          }
          if (isSelected) {
            if (!isTodayDate) outline = "border-2 border-primary";
            else if (hasEntry) { bg = "bg-primary"; textColor = "text-primary-foreground"; outline = "ring-2 ring-primary/60"; }
          }
          if (isTodayDate && !hasEntry) { outline = "border-2 border-primary"; bg = ""; textColor = "text-foreground"; }
          if (isTodayDate && hasEntry && !isSelected) outline = "ring-2 ring-white";
          return <div key={day.toISOString()} onClick={(e) => { e.stopPropagation(); onSelectedDateChange(day); }} style={{ flex: "0 0 calc((100% - 16px) / 3)" }} className={`snap-end flex flex-col items-center justify-center rounded-xl py-2 cursor-pointer transition-all ${bg} ${textColor} ${outline}`}>
            <span className="text-[10px] uppercase opacity-70 font-normal">{format(day, "EEE")}</span>
            <div className="flex items-center gap-0.5">{hasCounterActivity(day) && <img src={kettleBellAsset.url} alt="" className="w-[15px] h-[15px]" style={{ filter: 'brightness(0) invert(1)' }} />}<span className="text-lg font-bold">{format(day, "d")}</span></div>
          </div>;
        })}
      </div>
    </button>
    <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${isCalendarOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`} aria-hidden={!isCalendarOpen}>
      <div className="overflow-hidden min-h-0"><div className="p-5 pt-2">
        <div className="flex items-center justify-between mb-[6px] px-[10px]">
          <MonthButton label="Previous month" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}><ChevronLeft className="w-5 h-5 relative" /></MonthButton>
          <h2 className={`text-lg text-foreground font-semibold ${headingClassName ?? ""}`}>{format(currentMonth, "MMMM yyyy")}</h2>
          <MonthButton label="Next month" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}><ChevronRight className="w-5 h-5 relative" /></MonthButton>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-2">{weekDays.map((day, i) => <div key={i} className="text-center text-xs font-medium text-muted-foreground py-2">{day}</div>)}</div>
        <div className="grid grid-cols-7 gap-1">{calendarDays.map((day) => {
          const isCurrentMonth = isSameMonth(day, currentMonth), dayCount = getEntryForDate(day), dayProgress = getDailyProgress(day);
          const isSelected = isSameDay(day, selectedDate), isTodayDate = isToday(day), isFutureDate = isFuture(startOfDay(day)), hasEntry = dayCount > 0;
          const getProgressColor = () => {
            if (dayProgress >= 400) return { bg: "bg-[#FF8C00]", text: "text-black", dot: "bg-[#FF8C00]/60" };
            if (dayProgress >= 300) return { bg: "bg-[#FF2C2C]", text: "text-white", dot: "bg-[#FF2C2C]/60" };
            if (dayProgress >= 200) return { bg: "bg-[#C029DE]", text: "text-white", dot: "bg-[#C029DE]/60" };
            if (dayProgress >= 100) return { bg: "bg-[#7036FF]", text: "text-white", dot: "bg-[#7036FF]/60" };
            if (dayProgress > 0) return { bg: "bg-[#0ABAB5]/20", text: "text-[#0ABAB5]", dot: "bg-[#0ABAB5]" };
            return { bg: "", text: "text-foreground", dot: "" };
          };
          const colors = getProgressColor();
          return <button key={day.toISOString()} aria-label={format(day, "EEEE, d MMMM yyyy")} aria-pressed={isSelected} onClick={() => onSelectedDateChange(day)} className={`relative aspect-square rounded-full flex flex-col items-center justify-center text-sm font-medium transition-all ${!isCurrentMonth ? "text-[#CBCCCC]" : isSelected ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30" : isFutureDate ? "text-muted-foreground/40" : hasEntry ? `${colors.bg} ${colors.text}` : "text-foreground hover:bg-muted"} ${isTodayDate && !isSelected ? "ring-2 ring-white" : ""}`}>
            <div className="flex items-center gap-0.5">{hasCounterActivity(day) && isCurrentMonth && <img src={kettleBellAsset.url} alt="" className="w-[12.5px] h-[12.5px]" style={{ filter: 'brightness(0) invert(1)' }} />}<span>{format(day, "d")}</span></div>
            {hasEntry && !isSelected && isCurrentMonth && <div className={`w-1.5 h-1.5 rounded-full mt-0.5 ${colors.dot}`} />}
          </button>;
        })}</div>
      </div></div>
    </div>
  </div>;
}
