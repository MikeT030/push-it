import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { format, parseISO } from "date-fns";
import { Activity, Calendar, Flame } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Insights } from "@/lib/insights";
import wreathIcon from "@/assets/medal.svg";

/**
 * Shared insight cards. They only render an `Insights` result, so every screen
 * decides the date range (full history or one challenge period) by what it
 * passes to `computeInsights`.
 */

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Backdrop of the Insights layer, reused by layers that show these cards. */
export const insightsPanelSurface: CSSProperties = {
  backgroundColor: "var(--panel-base, #101214)",
  backgroundImage:
    "var(--panel-image, url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.14 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\"), radial-gradient(ellipse at top left, #0C2544 0%, #101214 90%))",
};

const formatBestDay = (date: string) => (date ? format(parseISO(date), "MMM d, yyyy") : "—");
const formatBestWeek = (key: string) => (key ? `Week of ${format(parseISO(key), "MMM d")}` : "—");
const formatBestMonth = (key: string) => (key ? format(parseISO(`${key}-01`), "MMMM yyyy") : "—");

export const InsightSection = ({
  icon,
  title,
  aside,
  tight,
  children,
}: {
  icon: ReactNode;
  title: string;
  aside?: ReactNode;
  /** Row-style cards ("Personal bests") sit closer to their header. */
  tight?: boolean;
  children: ReactNode;
}) => (
  <section className="bg-card/40 border border-[#3B404F] rounded-2xl p-5 text-left">
    <div className={`flex items-center justify-between gap-3 ${tight ? "mb-1" : "mb-4"}`}>
      <h3 className="text-lg text-foreground font-semibold flex items-center gap-2">
        {icon}
        {title}
      </h3>
      {aside}
    </div>
    {children}
  </section>
);

/** Rows separated by thin dividers, as in "Personal bests". */
export const InsightRows = ({ children }: { children: ReactNode[] }) => (
  <div className="divide-y divide-[#3B404F]">
    {children.map((child, i) => (
      <div
        key={i}
        className={i === 0 ? "pb-4" : i === children.length - 1 ? "pt-4" : "py-4"}
      >
        {child}
      </div>
    ))}
  </div>
);

export const BestRow = ({
  value,
  unit,
  label,
  sub,
}: {
  value: ReactNode;
  unit?: string;
  label?: string;
  sub: ReactNode;
}) => (
  <div className="flex flex-col items-start">
    <p className="text-2xl font-black text-foreground whitespace-nowrap">
      {value}
      {unit && <span className="text-xs font-medium text-muted-foreground ml-1">{unit}</span>}
      {label && <span className="text-xs font-medium text-muted-foreground ml-1">{label}</span>}
    </p>
    <p className="text-xs text-muted-foreground mt-1">{sub}</p>
  </div>
);

export const StatTile = ({ value, label }: { value: ReactNode; label: string }) => (
  <div className="bg-card/40 border border-[#3B404F] rounded-2xl p-3 flex flex-col items-center">
    <p className="text-2xl font-black text-foreground">{value}</p>
    <p className="text-[11px] text-muted-foreground mt-1 text-center">{label}</p>
  </div>
);

export const PersonalBestsCard = ({ insights }: { insights: Insights }) => (
  <InsightSection icon={<Flame className="w-4 h-4 text-[#FF2C2C]" fill="#FF2C2C" />} title="Personal bests" tight>
    <InsightRows>
      <BestRow value={insights.bestDay.count.toLocaleString()} unit="PU" label="/day" sub={formatBestDay(insights.bestDay.date)} />
      <BestRow value={insights.bestWeek.count.toLocaleString()} unit="PU" label="/week" sub={formatBestWeek(insights.bestWeek.key)} />
      <BestRow value={insights.bestMonth.count.toLocaleString()} unit="PU" label="/month" sub={formatBestMonth(insights.bestMonth.key)} />
    </InsightRows>
  </InsightSection>
);

export const ConsistencyCard = ({ insights }: { insights: Insights }) => (
  <InsightSection icon={<Activity className="w-4 h-4 text-white" />} title="Consistency">
    <div className="grid grid-cols-3 gap-3">
      <StatTile value={insights.avgPerDay.toLocaleString()} label="Ø PU/day" />
      <StatTile value={insights.daysLogged.toLocaleString()} label="Days logged" />
      <StatTile value={insights.bestStreak.toLocaleString()} label="Best streak" />
    </div>
  </InsightSection>
);

const newestFirst = (keys: string[]) => keys.slice().sort((a, b) => b.localeCompare(a));

export const GroupWinsCard = ({ insights }: { insights: Insights }) => (
  <InsightSection icon={<img src={wreathIcon} alt="" className="icon-on-surface w-4 h-4" />} title="Group wins">
    <div className="grid grid-cols-3 gap-3">
      <WinCell
        label="Daily"
        value={insights.dailyWins}
        items={newestFirst(insights.dailyWinKeys).map((k) => format(parseISO(k), "MMM d, yyyy"))}
        emptyText="No daily wins yet."
      />
      <WinCell
        label="Weekly"
        value={insights.weeklyWins}
        items={newestFirst(insights.weeklyWinKeys).map((k) => `Week of ${format(parseISO(k), "MMM d, yyyy")}`)}
        emptyText="No weekly wins yet."
      />
      <WinCell
        label="Monthly"
        value={insights.monthlyWins}
        items={newestFirst(insights.monthlyWinKeys).map((k) => format(parseISO(`${k}-01`), "MMMM yyyy"))}
        emptyText="No monthly wins yet."
      />
    </div>
  </InsightSection>
);

export const PushDaysCard = ({
  insights,
  description = "Average push-ups by weekday across your whole history.",
}: {
  insights: Insights;
  description?: string;
}) => (
  <InsightSection icon={<Calendar className="w-4 h-4 text-white" />} title="Your push days">
    <p className="text-xs text-muted-foreground mb-4">{description}</p>
    <WeekdayBarChart weekdayAvg={insights.weekdayAvg} maxAvg={insights.maxAvg} />
  </InsightSection>
);

const WinCell = ({
  label,
  value,
  items,
  emptyText,
}: {
  label: string;
  value: number;
  items: string[];
  emptyText: string;
}) => (
  <Popover>
    <PopoverTrigger asChild>
      <button
        type="button"
        className="bg-card/40 border border-[#3B404F] rounded-2xl p-3 flex flex-col items-center hover:bg-card/60 transition-colors"
      >
        <p className="text-2xl font-black text-foreground">{value}</p>
        <p className="text-[11px] text-muted-foreground mt-1">{label}</p>
      </button>
    </PopoverTrigger>
    <PopoverContent
      align="center"
      sideOffset={8}
      className="w-56 p-0 bg-[#1A1D24] border-[#3B404F]"
    >
      <div className="px-4 py-3 border-b border-[#3B404F]">
        <p className="text-xs font-semibold text-foreground">
          {label} wins{value > 0 ? ` · ${value}` : ""}
        </p>
      </div>
      <div className="max-h-64 overflow-y-auto py-1">
        {items.length === 0 ? (
          <p className="px-4 py-3 text-xs text-muted-foreground">{emptyText}</p>
        ) : (
          items.map((item) => (
            <div
              key={item}
              className="px-4 py-2 text-xs text-foreground border-b border-[#3B404F]/50 last:border-b-0"
            >
              {item}
            </div>
          ))
        )}
      </div>
    </PopoverContent>
  </Popover>
);

interface WeekdayBarChartProps {
  weekdayAvg: number[];
  maxAvg: number;
}

const WeekdayBarChart = ({ weekdayAvg, maxAvg }: WeekdayBarChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const barRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [animate, setAnimate] = useState(false);

  const avgBaseline =
    weekdayAvg.reduce((a, b) => a + b, 0) / Math.max(weekdayAvg.length, 1);

  useEffect(() => {
    setAnimate(false);
  }, [weekdayAvg]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const isInView = () => {
      const rect = el.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < window.innerHeight;
    };

    barRefs.current.forEach((b) => {
      if (b) {
        b.style.height = "0px";
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        b.offsetHeight;
      }
    });

    let rafId: number | null = null;
    let rafId2: number | null = null;
    const trigger = () => {
      rafId = requestAnimationFrame(() => {
        rafId2 = requestAnimationFrame(() => setAnimate(true));
      });
    };

    if (isInView()) {
      trigger();
      return () => {
        if (rafId !== null) cancelAnimationFrame(rafId);
        if (rafId2 !== null) cancelAnimationFrame(rafId2);
      };
    }

    const onScroll = () => {
      if (isInView()) {
        window.removeEventListener("scroll", onScroll, true);
        window.removeEventListener("resize", onScroll);
        trigger();
      }
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (rafId2 !== null) cancelAnimationFrame(rafId2);
    };
  }, [weekdayAvg]);

  return (
    <div ref={containerRef} className="flex items-end justify-between gap-2 h-32">
      {weekdayAvg.map((avg, i) => {
        const heightPct = maxAvg > 0 ? (avg / maxAvg) * 100 : 0;
        const percentage = avgBaseline > 0 ? (avg / avgBaseline) * 100 : 0;

        const isQuadTarget = percentage >= 301;
        const isTripleTarget = percentage >= 201 && percentage < 301;
        const isDoubleTarget = percentage >= 101 && percentage < 201;

        const getColorHex = () => {
          if (avg === 0) return null;
          if (isQuadTarget) return "#FF2C2C";
          if (isTripleTarget) return "#BA25D8";
          if (isDoubleTarget) return "#7036FF";
          return "#0ABAB5";
        };

        const colorHex = getColorHex();
        const hasFill = !!colorHex;

        const targetHeight = avg === 0 ? "4px" : `${Math.max(heightPct, 4)}%`;

        const denom = Math.max(percentage, 1);
        const rawStops: { color: string; y: number }[] = [
          { color: "#0ABAB5", y: 0 },
          { color: "#0ABAB5", y: 100 },
          { color: "#7036FF", y: 100 },
          { color: "#7036FF", y: 200 },
          { color: "#BA25D8", y: 200 },
          { color: "#BA25D8", y: 300 },
          { color: "#FF2C2C", y: 300 },
          { color: "#FF2C2C", y: 400 },
        ];
        const gradient = `linear-gradient(to top, ${rawStops
          .map((s) => `${s.color} ${(s.y / denom) * 100}%`)
          .join(", ")})`;

        const boundaries: { y: number; outer: string; inner: string }[] = [
          { y: 100, outer: "#0ABAB5", inner: "#7036FF" },
          { y: 200, outer: "#7036FF", inner: "#BA25D8" },
          { y: 300, outer: "#BA25D8", inner: "#FF2C2C" },
        ].filter((b) => percentage > b.y);

        const sweep =
          percentage >= 301
            ? { from: "#BA25D8", to: "#FF2C2C" }
            : percentage >= 201
              ? { from: "#7036FF", to: "#BA25D8" }
              : percentage >= 101
                ? { from: "#0ABAB5", to: "#7036FF" }
                : null;

        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full">
            <div className="relative flex-1 w-full flex items-end justify-center">
              {/* Track background */}
              <div className="absolute inset-x-0 top-0 bottom-0 flex justify-center pointer-events-none">
                <div className="w-full max-w-[20px] h-full rounded-full bg-white/5" />
              </div>

              {/* Bar */}
              <div
                ref={(el) => (barRefs.current[i] = el)}
                className="relative w-full max-w-[20px] rounded-full"
                style={{
                  height: animate ? targetHeight : "0px",
                  transition:
                    "height 1400ms cubic-bezier(0.33, 1, 0.68, 1)",
                  backgroundColor: hasFill ? undefined : "transparent",
                  boxShadow: colorHex
                    ? `var(--bar-glow-size, 0 0 12px) color-mix(in srgb, ${colorHex} var(--bar-glow-strength, 33.3333%), transparent)`
                    : undefined,
                }}
              >
                {/* Fill layer */}
                <div className="absolute inset-0 rounded-full overflow-hidden">
                  {hasFill &&
                    (percentage < 100 ? (
                      <div
                        className="absolute inset-0 rounded-full"
                        style={{ backgroundColor: "#0ABAB5" }}
                      />
                    ) : (
                      <>
                        <div
                          className="absolute inset-0 rounded-full"
                          style={{ background: gradient }}
                        />
                        {boundaries.map((b) => (
                          <div
                            key={b.y}
                            className="absolute left-1/2 rounded-full flex items-center justify-center"
                            style={{
                              bottom: `${(b.y / denom) * 100}%`,
                              width: 6,
                              height: 6,
                              transform: "translate(-50%, 50%)",
                              backgroundColor: b.outer,
                            }}
                          >
                            <div
                              className="rounded-full"
                              style={{
                                width: 3,
                                height: 3,
                                backgroundColor: b.inner,
                              }}
                            />
                          </div>
                        ))}
                      </>
                    ))}

                  {/* Final sweep */}
                  {hasFill && sweep && (
                    <div
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: `linear-gradient(to top, ${sweep.from}, ${sweep.to})`,
                        clipPath: animate
                          ? "inset(0 0 0 0)"
                          : "inset(100% 0 0 0)",
                        WebkitClipPath: animate
                          ? "inset(0 0 0 0)"
                          : "inset(100% 0 0 0)",
                        transition:
                          "clip-path 900ms cubic-bezier(0.65, 0, 0.35, 1) 1100ms, -webkit-clip-path 900ms cubic-bezier(0.65, 0, 0.35, 1) 1100ms",
                      }}
                    />
                  )}
                </div>

                {/* Count badge */}
                {avg > 0 && (
                  <div
                    className="absolute left-1/2 -translate-x-1/2 -top-3 flex items-center justify-center rounded-full bg-background border-2 shadow-md"
                    style={{
                      borderColor: colorHex ?? "hsl(var(--muted))",
                      minWidth: "26px",
                      height: "22px",
                      padding: "0 4px",
                      opacity: animate ? 1 : 0,
                      transform: `translate(-50%, ${animate ? "0" : "6px"})`,
                      transition:
                        "opacity 600ms ease 900ms, transform 600ms ease 900ms",
                    }}
                  >
                    <span className="text-[10px] font-bold leading-none text-white">
                      {Math.round(avg)}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <span
              className="text-[10px] text-muted-foreground"
              style={{
                opacity: animate ? 1 : 0,
                transform: animate ? "translateY(0)" : "translateY(4px)",
                transition: "opacity 400ms ease 1200ms, transform 400ms ease 1200ms",
              }}
            >
              {WEEKDAY_LABELS[i]}
            </span>
          </div>
        );
      })}
    </div>
  );
};
