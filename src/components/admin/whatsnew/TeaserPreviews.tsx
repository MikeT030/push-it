import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DemoVerticalTierBar } from "@/components/admin/disciplines/DemoTierBar";
import { buildSegments } from "@/lib/demoDisciplineConfig";
import { DailyDisciplineCard, card } from "@/components/kettlebell/DisciplinePanel";
import { DisciplineTabBar } from "@/components/kettlebell/DisciplineTabs";
import { kettlebellLoopFrame, KETTLEBELL_PREVIEW_WEEK, LOOP_MS, themePreviewAt, TEASER_THEMES, type TeaserTheme } from "@/lib/whatsNew";
import type { Discipline } from "@/lib/kettlebell";

const noop = () => {};
const SAMPLE_PUSHUPS = 40;
const SAMPLE_PU_TARGET = 82;
const KB_TARGET = 18;

/** True when the device asks for reduced motion; follows changes while the page is open. */
export const usePrefersReducedMotion = () => {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
};

/** Draws its children at `width` px and shrinks them to fit the space it is given, so a preview never pushes the buttons away. */
const FitScale = ({ width, children }: { width: number; children: ReactNode }) => {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const fit = () => {
      if (!i.offsetHeight || !o.clientWidth) return;
      setScale(Math.min(1, o.clientWidth / width, o.clientHeight / i.offsetHeight));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, [width]);

  return (
    <div ref={outer} className="relative flex-1 min-w-0 min-h-0 overflow-hidden">
      <div
        ref={inner}
        className="absolute left-1/2 top-1/2"
        style={{ width, transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
};

/** Wrapper that makes a preview a picture: it cannot be tapped, focused or read out piece by piece. */
const Picture = ({ label, children, testId }: { label: string; children: ReactNode; testId: string }) => (
  <div role="img" aria-label={label} data-testid={testId} className="flex flex-1 min-h-0 gap-3">
    <div aria-hidden="true" className="flex flex-1 min-h-0 gap-3 pointer-events-none select-none" {...{ inert: "" }}>
      {children}
    </div>
  </div>
);

const PushupCard = () => (
  <DailyDisciplineCard
    d="pushups" todayCount={SAMPLE_PUSHUPS} dailyTarget={SAMPLE_PU_TARGET}
    progress={(SAMPLE_PUSHUPS / SAMPLE_PU_TARGET) * 100} step={6} onAdjust={noop}
  />
);
const KettlebellCard = ({ minutes }: { minutes: number }) => (
  <DailyDisciplineCard
    d="kettlebell" todayCount={minutes} dailyTarget={KB_TARGET}
    progress={(minutes / KB_TARGET) * 100} step={6} onAdjust={noop}
  />
);

const FINGER: Record<string, { left: string; top: string; opacity: number; scale: number }> = {
  hidden: { left: "74%", top: "52%", opacity: 0, scale: 1 },
  start: { left: "74%", top: "52%", opacity: 0.6, scale: 1 },
  swiped: { left: "26%", top: "52%", opacity: 0.6, scale: 1 },
  button: { left: "50%", top: "var(--tap-y, 70%)", opacity: 0.6, scale: 1 },
  tap: { left: "50%", top: "var(--tap-y, 70%)", opacity: 0.6, scale: 0.72 },
};

const TabsAndCard = ({ tab, minutes }: { tab: Discipline; minutes: number }) => (
  <div className="space-y-3">
    <DisciplineTabBar active={tab} onSelect={noop} />
    <div className="overflow-hidden">
      <div
        className="flex w-[200%] items-start transition-transform duration-[600ms] ease-in-out"
        style={{ transform: `translateX(${tab === "kettlebell" ? "-50%" : "0"})` }}
      >
        <div className="w-1/2"><PushupCard /></div>
        <div className="w-1/2" data-kb-pane><KettlebellCard minutes={minutes} /></div>
      </div>
    </div>
  </div>
);

/** Fixed example only: shared tier bars, same surfaces and styling as kettlebell Weekly. */
const KettlebellWeeklyPreview = ({ grow, still = false }: { grow: boolean; still?: boolean }) => (
  <div className={`${card} whatsnew-kb-weekly ${still ? "whatsnew-kb-still" : ""}`} data-testid="whatsnew-kb-weekly">
    <h3 className="text-lg font-semibold px-[10px] mb-[6px]">Weekly</h3>
    <div className="h-px mb-4 mx-[10px] bg-[#3b404f]" />
    <div className="flex justify-between px-[10px] py-[10px]">
      <div><p className="font-black text-xl">66</p><p className="text-sm text-muted-foreground">min logged</p></div>
      <div className="text-right"><p className="font-bold text-xl">18 min</p><p className="text-sm text-muted-foreground">daily target</p></div>
    </div>
    <div className="flex items-end justify-between gap-1 h-28 mx-[10px] my-3">
      {KETTLEBELL_PREVIEW_WEEK.map((minutes, i) => (
        <div key={i} className="flex flex-col items-center flex-1 h-full" data-testid={`whatsnew-kb-bar-${i}`} data-minutes={minutes} data-pct={minutes / KB_TARGET * 100}>
          <DemoVerticalTierBar segments={buildSegments({ kettlebell: grow ? minutes : 0 })} pct={grow ? minutes / KB_TARGET * 100 : 0} heightPct={grow ? minutes / 24 * 100 : 0} label={minutes ? `${minutes}` : undefined} />
          <span className={`text-[10px] mt-1 ${i === 5 ? "text-primary font-bold" : "text-muted-foreground"}`}>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}</span>
        </div>
      ))}
    </div>
  </div>
);

/** Step 1: calm swipe, one tap, scroll to Weekly, pause, then return. Nine seconds per loop. */
export const KettlebellPreview = ({ reducedMotion }: { reducedMotion: boolean }) => {
  const [ms, setMs] = useState(0);
  const daily = useRef<HTMLDivElement>(null);
  const [windowHeight, setWindowHeight] = useState(400);
  const [tapY, setTapY] = useState(280);

  useEffect(() => {
    if (reducedMotion) return;
    const start = performance.now();
    const id = window.setInterval(() => setMs(performance.now() - start), 40);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  // Match the existing Daily-plus-tabs footprint, not the full scrolling content height.
  useLayoutEffect(() => {
    const b = daily.current;
    if (!b) return;
    const measure = () => {
      setWindowHeight(b.offsetHeight);
      const ring = b.querySelector<HTMLElement>('[data-kb-pane] [aria-label="PUMP IT"]');
      if (!ring) return;
      let y = ring.offsetHeight / 2;
      for (let el: HTMLElement | null = ring; el && el !== b; el = el.offsetParent as HTMLElement | null) y += el.offsetTop;
      setTapY(y);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    return () => ro.disconnect();
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <Picture testId="whatsnew-kettlebell-still" label="Side by side: Kettlebell Daily at 6 minutes, and Weekly with finished bars including Friday at 24 minutes.">
        <FitScale width={300}><KettlebellCard minutes={6} /></FitScale>
        <FitScale width={300}><KettlebellWeeklyPreview grow still /></FitScale>
      </Picture>
    );
  }

  const frame = kettlebellLoopFrame(ms);
  const f = FINGER[frame.finger];
  return (
    <Picture testId="whatsnew-kettlebell-loop" label="Nine-second animation: swipe to Kettlebell, tap Pump it once for 6 minutes, scroll to Weekly tier bars, and return to Push-ups.">
      <FitScale width={320}>
        <div className="relative overflow-hidden" style={{ height: windowHeight }} data-testid="whatsnew-kb-window" data-tab={frame.tab} data-minutes={frame.minutes} data-phase={frame.phase} data-scroll={frame.scroll}>
          <div className="relative" style={{ transform: `translateY(${-frame.scroll * (windowHeight + 12)}px)` }}>
            <div ref={daily} className="relative">
              <TabsAndCard tab={frame.tab} minutes={frame.minutes} />
              <span
                className="absolute z-10 w-9 h-9 rounded-full border transition-all duration-[600ms] ease-in-out"
                style={{
                  left: f.left, top: frame.finger === "button" || frame.finger === "tap" ? tapY : f.top,
                  opacity: f.opacity, transform: `translate(-50%, -50%) scale(${f.scale})`,
                  background: "hsl(var(--foreground) / 0.18)", borderColor: "hsl(var(--foreground) / 0.35)",
                }}
              />
            </div>
            <div className="mt-3">
              <KettlebellWeeklyPreview key={Math.floor(ms / LOOP_MS)} grow={frame.weekly} />
            </div>
          </div>
        </div>
      </FitScale>
    </Picture>
  );
};

const ThemedCard = ({ theme, className = "" }: { theme: TeaserTheme; className?: string }) => (
  <div
    data-color-theme={theme}
    className={`theme-scope rounded-2xl p-3 border ${className}`}
    style={{ borderColor: "var(--surface-border)" }}
  >
    <PushupCard />
  </div>
);

/** Step 2 only: all three real themes, cycling until a choice holds the preview. */
export const ThemePreview = ({ reducedMotion, pickedTheme }: { reducedMotion: boolean; pickedTheme: TeaserTheme | null }) => {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (reducedMotion || pickedTheme) return;
    const start = performance.now();
    const id = window.setInterval(() => setElapsed(performance.now() - start), 100);
    return () => window.clearInterval(id);
  }, [reducedMotion, pickedTheme]);

  if (reducedMotion && !pickedTheme) {
    return (
      <Picture testId="whatsnew-theme-still" label="Side by side: the Daily card in Classic, Midnight, and Frost.">
        {TEASER_THEMES.map((theme) => <FitScale key={theme} width={300}><ThemedCard theme={theme} /></FitScale>)}
      </Picture>
    );
  }

  const theme = themePreviewAt(elapsed, pickedTheme);
  return (
    <Picture testId="whatsnew-theme-loop" label={`Daily card preview: ${theme}. ${pickedTheme ? "Selected theme, cycling stopped." : "Cycles Classic, Midnight, and Frost."}`}>
      <FitScale width={320}>
        <div className="relative" data-testid="whatsnew-theme-frame" data-theme={theme} data-cycling={!pickedTheme && !reducedMotion}>
          {TEASER_THEMES.map((t, i) => (
            <ThemedCard key={t} theme={t} className={`${i ? "absolute inset-0" : ""} ${reducedMotion ? "" : "transition-opacity duration-[400ms]"} ${theme === t ? "opacity-100" : "opacity-0"}`} />
          ))}
        </div>
      </FitScale>
    </Picture>
  );
};
