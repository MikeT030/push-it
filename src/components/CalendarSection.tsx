import { useState, useEffect, useMemo, useRef } from "react";
import { format, addMonths, subMonths, subDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isFuture, startOfDay, isSameMonth } from "date-fns";
import { ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import { usePushUpData } from "@/hooks/usePushUpData";

interface CalendarSectionProps {
  /** Read-only discipline data; omitted on the live push-up page. */
  previewData?: { getEntryForDate: (date: Date) => number; getDailyProgress: (date: Date) => number; isLoaded: boolean };
  defaultExpanded?: boolean;
}

const CalendarSection = ({ previewData, defaultExpanded = false }: CalendarSectionProps = {}) => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [isCalendarOpen, setIsCalendarOpen] = useState(defaultExpanded);
  const [visibleMonth, setVisibleMonth] = useState<Date>(new Date());
  const miniScrollRef = useRef<HTMLDivElement>(null);

  const personalData = usePushUpData();
  const { getEntryForDate, getDailyProgress, isLoaded } = previewData ?? personalData;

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
    // Today stays at the rightmost; any other day centers in the 3-day view
    const target = isToday(date)
      ? el.scrollWidth - el.clientWidth
      : child.offsetLeft + child.offsetWidth / 2 - el.clientWidth / 2;
    el.scrollTo({ left: target, behavior: smooth ? "smooth" : "auto" });
  };

  useEffect(() => {
    if (miniScrollRef.current) {
      miniScrollRef.current.scrollLeft = miniScrollRef.current.scrollWidth;
    }
  }, [isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    scrollMiniToDate(selectedDate);
  }, [selectedDate, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isCalendarOpen) {
      setSelectedDate(new Date());
      requestAnimationFrame(() => {
        if (miniScrollRef.current) {
          miniScrollRef.current.scrollLeft = miniScrollRef.current.scrollWidth;
        }
      });
    }
  }, [isCalendarOpen, isLoaded]);

  useEffect(() => {
    const el = miniScrollRef.current;
    if (!el) return;
    const updateVisibleMonth = () => {
      const children = Array.from(el.children) as HTMLElement[];
      if (children.length === 0) return;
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

  return (
    <>
      {/* Mini Calendar */}
      <button
        onClick={() => setIsCalendarOpen((v) => !v)}
        className={`w-full card-glass rounded-2xl p-3 pt-6 pb-8 animate-slide-up transition-all duration-300 ease-out hover:opacity-90 px-[10px] border border-[#3B404F] ${isCalendarOpen ? "rounded-b-none mb-0 pb-4" : "mb-3"}`}
        aria-label="Toggle calendar"
      >
        <div className="flex items-center justify-between px-1 mb-[6px] pl-[10px] pr-[10px]">
          <h2 className="text-lg text-foreground font-semibold">Calendar</h2>
          {isCalendarOpen ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
        </div>
        <p className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2 px-1">
          {format(visibleMonth, "MMMM yyyy")}
        </p>
        <div
          ref={miniScrollRef}
          onClick={(e) => e.stopPropagation()}
          className="flex gap-2 overflow-x-auto scrollbar-hide snap-x snap-mandatory pt-[4px] pb-[4px] mx-[2px] pl-[2px] pr-[2px]"
        >
          {miniDays.map((day) => {
            const isSelected = isSameDay(day, selectedDate);
            const isTodayDate = isToday(day);
            const dayProgress = getDailyProgress(day);
            const dayCount = getEntryForDate(day);
            const hasEntry = dayCount > 0;

            let bg = "";
            let textColor = "text-foreground";
            let outline = "";

            if (hasEntry) {
              if (dayProgress >= 400) { bg = "bg-[#FF8C00]"; textColor = "text-black"; }
              else if (dayProgress >= 300) { bg = "bg-[#FF2C2C]"; textColor = "text-white"; }
              else if (dayProgress >= 200) { bg = "bg-[#C029DE]"; textColor = "text-white"; }
              else if (dayProgress >= 100) { bg = "bg-[#7036FF]"; textColor = "text-white"; }
              else { bg = "bg-[#0ABAB5]/20"; textColor = "text-[#0ABAB5]"; }
            }

            if (isSelected) {
              if (!isTodayDate) {
                outline = "border-2 border-primary";
              } else if (hasEntry) {
                bg = "bg-primary";
                textColor = "text-primary-foreground";
                outline = "ring-2 ring-primary/60";
              }
            }

            if (isTodayDate && !hasEntry) {
              outline = "border-2 border-primary";
              bg = "";
              textColor = "text-foreground";
            }

            if (isTodayDate && hasEntry && !isSelected) {
              outline = "ring-2 ring-white";
            }

            return (
              <div
                key={day.toISOString()}
                onClick={(e) => { e.stopPropagation(); setSelectedDate(day); }}
                style={{ flex: "0 0 calc((100% - 16px) / 3)" }}
                className={`snap-end flex flex-col items-center justify-center rounded-xl py-2 cursor-pointer transition-all ${bg} ${textColor} ${outline}`}
              >
                <span className="text-[10px] uppercase opacity-70 font-normal">{format(day, "EEE")}</span>
                <span className="text-lg font-bold">{format(day, "d")}</span>
              </div>
            );
          })}
        </div>
      </button>

      {/* Expanded Calendar */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          isCalendarOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
        aria-hidden={!isCalendarOpen}
      >
        <div className="overflow-hidden min-h-0">
          <div className="card-glass rounded-2xl rounded-t-none border-t-0 p-5 pt-2">
            <div className="flex items-center justify-between mb-[6px] px-[10px]">
              <button
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                aria-label="Previous month"
                className="relative w-10 h-10 rounded-full flex items-center justify-center text-slate-100 transition-all duration-150 ease-out active:translate-y-[1px] active:scale-[0.98] overflow-hidden"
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
              >
                <span
                  className="pointer-events-none absolute inset-x-[18%] top-[10%] h-[8%] rounded-full opacity-30"
                  style={{
                    background: 'linear-gradient(to bottom, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 100%)',
                    filter: 'blur(3px)',
                  }}
                />
                <ChevronLeft className="w-5 h-5 relative" />
              </button>
              <h2 className="text-lg text-foreground font-semibold">{format(currentMonth, "MMMM yyyy")}</h2>
              <button
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                aria-label="Next month"
                className="relative w-10 h-10 rounded-full flex items-center justify-center text-slate-100 transition-all duration-150 ease-out active:translate-y-[1px] active:scale-[0.98] overflow-hidden"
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
              >
                <span
                  className="pointer-events-none absolute inset-x-[18%] top-[10%] h-[8%] rounded-full opacity-30"
                  style={{
                    background: 'linear-gradient(to bottom, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 100%)',
                    filter: 'blur(3px)',
                  }}
                />
                <ChevronRight className="w-5 h-5 relative" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
              {weekDays.map((day, i) => <div key={i} className="text-center text-xs font-medium text-muted-foreground py-2">{day}</div>)}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day) => {
                const isCurrentMonth = isSameMonth(day, currentMonth);
                const dayCount = getEntryForDate(day);
                const dayProgress = getDailyProgress(day);
                const isSelected = isSameDay(day, selectedDate);
                const isTodayDate = isToday(day);
                const isFutureDate = isFuture(startOfDay(day));
                const hasEntry = dayCount > 0;

                const getProgressColor = () => {
                  if (dayProgress >= 400) return { bg: "bg-[#FF8C00]", text: "text-black", dot: "bg-[#FF8C00]/60" };
                  if (dayProgress >= 300) return { bg: "bg-[#FF2C2C]", text: "text-white", dot: "bg-[#FF2C2C]/60" };
                  if (dayProgress >= 200) return { bg: "bg-[#C029DE]", text: "text-white", dot: "bg-[#C029DE]/60" };
                  if (dayProgress >= 100) return { bg: "bg-[#7036FF]", text: "text-white", dot: "bg-[#7036FF]/60" };
                  if (dayProgress > 0) return { bg: "bg-[#0ABAB5]/20", text: "text-[#0ABAB5]", dot: "bg-[#0ABAB5]" };
                  return { bg: "", text: "text-foreground", dot: "" };
                };
                const colors = getProgressColor();

                let bg = "";
                let textColor = colors.text;
                let outline = "";

                if (hasEntry) {
                  bg = colors.bg;
                }

                if (isSelected) {
                  if (!isTodayDate) {
                    outline = "border-2 border-primary";
                  } else if (hasEntry) {
                    bg = "bg-primary";
                    textColor = "text-primary-foreground";
                    outline = "ring-2 ring-primary/60";
                  }
                }

                if (isTodayDate && !hasEntry) {
                  outline = "border-2 border-primary";
                  bg = "";
                  textColor = "text-foreground";
                }

                if (isTodayDate && hasEntry && !isSelected) {
                  outline = "ring-2 ring-white";
                }

                return (
                  <button key={day.toISOString()} onClick={() => setSelectedDate(day)} className={`aspect-square rounded-full flex flex-col items-center justify-center text-sm font-medium transition-all ${!isCurrentMonth ? "text-muted-foreground/30" : isFutureDate ? "text-muted-foreground/40" : isSelected && isTodayDate && hasEntry ? `${bg} ${textColor} shadow-lg shadow-primary/30` : `${bg} ${textColor}`} ${outline}`}>
                    <span>{format(day, "d")}</span>
                    {hasEntry && !isSelected && isCurrentMonth && <div className={`w-1.5 h-1.5 rounded-full mt-0.5 ${colors.dot}`} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CalendarSection;
