import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DailyDisciplineCard } from "@/components/kettlebell/DisciplinePanel";
import { DisciplineTabBar } from "@/components/kettlebell/DisciplineTabs";
import { kettlebellLoopFrame, themePreviewAt, TEASER_THEMES, type TeaserTheme } from "@/lib/whatsNew";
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
  start: { left: "74%", top: "52%", opacity: 1, scale: 1 },
  swiped: { left: "26%", top: "52%", opacity: 1, scale: 1 },
  button: { left: "50%", top: "var(--tap-y, 70%)", opacity: 1, scale: 1 },
  tap: { left: "50%", top: "var(--tap-y, 70%)", opacity: 1, scale: 0.72 },
};

const TabsAndCard = ({ tab, minutes }: { tab: Discipline; minutes: number }) => (
  <div className="space-y-3">
    <DisciplineTabBar active={tab} onSelect={noop} />
    <div className="overflow-hidden">
      <div
        className="flex w-[200%] items-start transition-transform duration-500 ease-out"
        style={{ transform: `translateX(${tab === "kettlebell" ? "-50%" : "0"})` }}
      >
        <div className="w-1/2"><PushupCard /></div>
        <div className="w-1/2" data-kb-pane><KettlebellCard minutes={minutes} /></div>
      </div>
    </div>
  </div>
);

/** Step 1: swipe from Push-ups to Kettlebell, one PUMP IT tap, 0 -> 6 min, back again. About 4s per loop. */
export const KettlebellPreview = ({ reducedMotion }: { reducedMotion: boolean }) => {
  const [ms, setMs] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const [tapY, setTapY] = useState<string | null>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const start = performance.now();
    const id = window.setInterval(() => setMs(performance.now() - start), 100);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  // Aim the touch dot at the middle of the real PUMP IT ring.
  useLayoutEffect(() => {
    const b = box.current;
    const ring = b?.querySelector<HTMLElement>('[data-kb-pane] [aria-label="PUMP IT"]');
    if (!b || !ring || !b.offsetHeight) return;
    let y = ring.offsetHeight / 2;
    for (let el: HTMLElement | null = ring; el && el !== b; el = el.offsetParent as HTMLElement | null) y += el.offsetTop;
    setTapY(`${(y / b.offsetHeight) * 100}%`);
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <Picture testId="whatsnew-kettlebell-still" label="Before and after: the Push-ups tab, then the Kettlebell tab showing 6 minutes after one tap on Pump it.">
        <FitScale width={300}><TabsAndCard tab="pushups" minutes={0} /></FitScale>
        <FitScale width={300}><TabsAndCard tab="kettlebell" minutes={6} /></FitScale>
      </Picture>
    );
  }

  const frame = kettlebellLoopFrame(ms);
  const f = FINGER[frame.finger];
  return (
    <Picture testId="whatsnew-kettlebell-loop" label="Animation: a swipe left moves from the Push-ups tab to the Kettlebell tab, one tap on Pump it logs 6 minutes.">
      <FitScale width={320}>
        <div ref={box} className="relative" data-tab={frame.tab} data-minutes={frame.minutes} style={tapY ? ({ "--tap-y": tapY } as React.CSSProperties) : undefined}>
          <TabsAndCard tab={frame.tab} minutes={frame.minutes} />
          <span
            className="absolute z-10 w-9 h-9 rounded-full border-2 transition-all duration-500 ease-in-out"
            style={{
              left: f.left, top: f.top, opacity: f.opacity,
              transform: `translate(-50%, -50%) scale(${f.scale})`,
              background: "hsl(var(--foreground) / 0.28)",
              borderColor: "hsl(var(--foreground) / 0.7)",
              boxShadow: "0 0 0 6px hsl(var(--foreground) / 0.10)",
            }}
          />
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
