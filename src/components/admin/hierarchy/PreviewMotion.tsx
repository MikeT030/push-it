import { useEffect, useRef, useState } from "react";

/** Same 1.2-second cubic count-up as the live group goal, without any data writes. */
export function AnimatedValue({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(value); return; }
    const el = ref.current;
    if (!el) return;
    setShown(0);
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const progress = Math.min((now - start) / 1200, 1);
        setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))));
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);
  return <span ref={ref}>{shown.toLocaleString()}</span>;
}

export function PreviewTrack({ value, target }: { value: number; target: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);
  const percent = target > 0 ? Math.round(value / target * 100) : 0;
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setRevealed(true); return; }
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      frame = requestAnimationFrame(() => setRevealed(true));
      observer.disconnect();
    });
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);
  return <div ref={ref} role="progressbar" aria-label="Progress" aria-valuenow={percent} className="h-2 rounded-full bg-[var(--surface-track)] overflow-hidden"><div className="h-full rounded-full bg-primary transition-[width] duration-1000 motion-reduce:transition-none" style={{ width: `${revealed ? Math.min(100, Math.max(0, percent)) : 0}%` }} /></div>;
}
