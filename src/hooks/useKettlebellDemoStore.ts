import { useCallback, useState } from "react";
import { format, startOfWeek, addDays } from "date-fns";
import { DEFAULT_KETTLEBELL_FACTOR, DEFAULT_DEMO_DAILY_TARGET, type DemoDay } from "@/lib/kettlebellDemo";

// In-memory demo store only: never touches real push-up tables.
export const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

export function useKettlebellDemoStore() {
  const [factor, setFactor] = useState(DEFAULT_KETTLEBELL_FACTOR);
  const [dailyTarget, setDailyTarget] = useState(DEFAULT_DEMO_DAILY_TARGET);
  const [days, setDays] = useState<Record<string, DemoDay>>({});

  const adjust = useCallback((date: Date, field: keyof DemoDay, delta: number) => {
    setDays((prev) => {
      const k = dayKey(date);
      const cur = prev[k] ?? { pushUps: 0, rounds: 0 };
      return { ...prev, [k]: { ...cur, [field]: Math.max(0, cur[field] + delta) } };
    });
  }, []);

  const reset = useCallback(() => setDays({}), []);

  const loadSampleWeek = useCallback(() => {
    const mon = startOfWeek(new Date(), { weekStartsOn: 1 });
    const sample: DemoDay[] = [
      { pushUps: 120, rounds: 0 },
      { pushUps: 80, rounds: 1 },
      { pushUps: 0, rounds: 3 },
      { pushUps: 120, rounds: 0 },
    ];
    setDays((prev) => {
      const next = { ...prev };
      sample.forEach((s, i) => (next[dayKey(addDays(mon, i))] = s));
      return next;
    });
  }, []);

  return { factor, setFactor, dailyTarget, setDailyTarget, days, adjust, reset, loadSampleWeek };
}

export type KettlebellDemoStore = ReturnType<typeof useKettlebellDemoStore>;
