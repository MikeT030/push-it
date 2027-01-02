// Pure helpers for the admin-only "Demo Welcome" sandbox. No backend access here.
export const DEMO_PUSHUP_TIERS = [50, 60, 70, 82];
export const KB_MIN_PER_WEEK = 18;
/** Daily estimate for a demo end-of-year goal; demo workouts start at zero. */
export const demoEoyDaily = (goal: number, daysRemaining: number) =>
  Math.ceil(Math.max(0, Math.floor(goal)) / Math.max(1, daysRemaining));
export const KB_WEEKLY_OPTIONS = [
  { minutes: 18, hint: "1 workout" },
  { minutes: 36, hint: "2 workouts" },
  { minutes: 54, hint: "3 workouts" },
  { minutes: 72, hint: "3 × Athlete" },
];

/** Minutes for the rest of the year: minutes per week × remaining days ÷ 7. */
export const kbMinutesByYearEnd = (minPerWeek: number, daysRemaining: number) =>
  Math.round((minPerWeek * daysRemaining) / 7);

/** Full-year reference: minutes per week × 52 ÷ 60, in whole hours. */
export const kbHoursPerYear = (minPerWeek: number) => Math.round((minPerWeek * 52) / 60);

export const isValidKbGoal = (minPerWeek: number) =>
  Number.isFinite(minPerWeek) && minPerWeek >= KB_MIN_PER_WEEK;

export const secondaryLabel = (hasPushupChoice: boolean) =>
  hasPushupChoice ? "Confirm & add kettlebell" : "Kettlebell only";

export const summaryLine = (goals: { pushupsPerDay?: number | null; kbMinPerWeek?: number | null }) =>
  [
    goals.pushupsPerDay ? `Push-ups: ${goals.pushupsPerDay.toLocaleString("en-US")} / day` : null,
    goals.kbMinPerWeek ? `Kettlebell: ${goals.kbMinPerWeek.toLocaleString("en-US")} min / week` : null,
  ]
    .filter(Boolean)
    .join(" · ");
