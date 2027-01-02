import { useEffect, useRef, useState, type ReactNode } from "react";
import { isTabSwipe } from "@/lib/kettlebellFlag";
import { MuscleIcon } from "@/components/BottomNav";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";
import type { Discipline } from "@/lib/kettlebell";

/** True when the touch began in something that scrolls sideways itself (week chips, calendar strip) or an input. */
const startsInScroller = (target: HTMLElement, zone: Element) => {
  for (let el: HTMLElement | null = target; el && el !== zone; el = el.parentElement) {
    if (el.matches("[data-horizontal-scroll], input")) return true;
    if (el.scrollWidth > el.clientWidth + 1) {
      const ox = getComputedStyle(el).overflowX;
      if (ox === "auto" || ox === "scroll") return true;
    }
  }
  return false;
};

const DISCIPLINES: { id: Discipline; label: string }[] = [
  { id: "pushups", label: "Push-ups" },
  { id: "kettlebell", label: "Kettlebell" },
];

/** The round Push-ups | Kettlebell switch, also used by the "What's new" teaser preview. */
export const DisciplineTabBar = ({ active, onSelect, hierarchy = false }: { active: Discipline; onSelect: (d: Discipline) => void; hierarchy?: boolean }) => (
  <div role="tablist" aria-label="Discipline" className={hierarchy ? "hierarchy-disciplines flex justify-start gap-2" : "wepush-discipline-switcher flex justify-center gap-[14px] animate-fade-in"}>
    {DISCIPLINES.map(({ id, label }) => (
      <button
        key={id} type="button" role="tab" aria-label={label} aria-selected={active === id} onClick={() => onSelect(id)}
        className={hierarchy ? `h-11 flex items-center gap-2 px-3 rounded-full border ${active===id ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}` : "wepush-discipline-button flex flex-col items-center gap-1.5 min-w-[58px] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"}
      >
        <span aria-hidden="true" className={hierarchy ? "flex items-center justify-center" : "wepush-discipline-circle flex h-11 w-11 items-center justify-center rounded-full border"}>
          {id === "pushups"
            ? <MuscleIcon className="h-5 w-5" fill="currentColor" />
            : <span className="h-5 w-5" style={{ backgroundColor: "currentColor", mask: `url(${kettleBellAsset.url}) center / contain no-repeat`, WebkitMask: `url(${kettleBellAsset.url}) center / contain no-repeat` }} />}
        </span>
        <span className={hierarchy ? "text-[11px] whitespace-nowrap" : "wepush-discipline-label text-[11px] leading-[14px] whitespace-nowrap"}>{label}</span>
      </button>
    ))}
  </div>
);

/**
 * Push-ups | Kettlebell tabs for You Push. With `enabled` false it renders the push-up content alone,
 * exactly as before. Always starts on Push-ups; swipes only count inside a `data-swipe-zone` (the Daily card).
 */
const DisciplineTabs = ({ enabled, children, kettlebell, hierarchy = false }: { enabled: boolean; children: ReactNode; kettlebell: ReactNode; hierarchy?: boolean }) => {
  const [tab, setTab] = useState<Discipline>("pushups");
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!enabled) setTab("pushups");
  }, [enabled]);

  const onTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    const zone = target.closest("[data-swipe-zone]");
    touch.current = zone && !startsInScroller(target, zone) ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touch.current;
    touch.current = null;
    if (!s) return;
    const dx = e.changedTouches[0].clientX - s.x;
    const dy = e.changedTouches[0].clientY - s.y;
    if (isTabSwipe(dx, dy)) setTab(dx < 0 ? "kettlebell" : "pushups");
  };

  const active = enabled ? tab : "pushups";

  return (
    <div onTouchStart={enabled ? onTouchStart : undefined} onTouchEnd={enabled ? onTouchEnd : undefined}>
      {enabled && (
        <div className="mb-[14px]">
          <DisciplineTabBar hierarchy={hierarchy} active={active} onSelect={setTab} />
        </div>
      )}
      <div className={active === "pushups" ? "space-y-3" : "hidden"}>{children}</div>
      {enabled && <div className={active === "kettlebell" ? "animate-fade-in" : "hidden"}>{kettlebell}</div>}
    </div>
  );
};

export default DisciplineTabs;
