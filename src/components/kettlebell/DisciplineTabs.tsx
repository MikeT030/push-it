import { useEffect, useRef, useState, type ReactNode } from "react";
import { isTabSwipe } from "@/lib/kettlebellFlag";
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

/** The Push-ups | Kettlebell switch on its own, also used by the "What's new" teaser preview. */
export const DisciplineTabBar = ({ active, onSelect }: { active: Discipline; onSelect: (d: Discipline) => void }) => (
  <div role="tablist" aria-label="Discipline" className="relative grid grid-cols-2 rounded-xl border border-[#3B404F] p-1 animate-fade-in">
      <div
        className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg border border-[#0ABAB5] bg-[#0ABAB5]/15 transition-transform duration-300"
        style={{ transform: `translateX(${active === "pushups" ? 0 : 100}%)` }}
      />
      {(["pushups", "kettlebell"] as Discipline[]).map((d) => (
        <button
          key={d} role="tab" aria-selected={active === d} onClick={() => onSelect(d)}
          className={`relative z-10 py-2 text-sm font-semibold transition-colors ${active === d ? "text-[#0ABAB5]" : "text-muted-foreground"}`}
        >
          {d === "pushups" ? "Push-ups" : "Kettlebell"}
        </button>
      ))}
    </div>
);

/**
 * Push-ups | Kettlebell tabs for You Push. With `enabled` false it renders the push-up content alone,
 * exactly as before. Always starts on Push-ups; swipes only count inside a `data-swipe-zone` (the Daily card).
 */
const DisciplineTabs = ({ enabled, children, kettlebell }: { enabled: boolean; children: ReactNode; kettlebell: ReactNode }) => {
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
    <div className="space-y-3" onTouchStart={enabled ? onTouchStart : undefined} onTouchEnd={enabled ? onTouchEnd : undefined}>
      {enabled && (
        <DisciplineTabBar active={active} onSelect={setTab} />
      )}
      <div className={active === "pushups" ? "space-y-3" : "hidden"}>{children}</div>
      {enabled && <div className={active === "kettlebell" ? "animate-fade-in" : "hidden"}>{kettlebell}</div>}
    </div>
  );
};

export default DisciplineTabs;
