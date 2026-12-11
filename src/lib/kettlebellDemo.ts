// Single source for the kettlebell conversion factor; move to config later.
export const DEFAULT_KETTLEBELL_FACTOR = 60;
export const DEFAULT_DEMO_DAILY_TARGET = 111;

export interface DemoDay { pushUps: number; rounds: number }

export const combinedPU = (d: DemoDay | undefined, factor: number) =>
  d ? d.pushUps + d.rounds * factor : 0;

export const weeklyTarget = (dailyTarget: number) => dailyTarget * 7;

export const percentOf = (value: number, target: number) =>
  target > 0 ? Math.round((value / target) * 100) : 0;

export const formatBreakdown = (d: DemoDay | undefined) => {
  const p = d?.pushUps ?? 0;
  const r = d?.rounds ?? 0;
  return `${p} PU + ${r} round${r === 1 ? "" : "s"}`;
};
