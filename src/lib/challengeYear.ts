/** Shared calendar-year boundaries for the yearly push-up challenge. */
export const challengeYear = (now = new Date()) => Number(new Intl.DateTimeFormat("en", {
  timeZone: "Europe/Berlin", year: "numeric",
}).format(now));

/** Berlin's calendar date represented locally for date-fns and date-only UI. */
export const challengeToday = (now = new Date()) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Berlin", year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(now).map(p => [p.type, p.value]));
  return new Date(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
};

/** A previous year's stored goal is not a new-year target. */
export const goalForYear = (goal: number, goalYear: number | null, year: number) => goalYear === year ? goal : 0;

/** Inclusive days left, using the same Berlin calendar as goal saving. */
export const challengeDaysRemaining = (now = new Date()) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Berlin", year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(now).map(p => [p.type, p.value]));
  const year = Number(parts.year);
  return Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, Number(parts.month) - 1, Number(parts.day))) / 86400000);
};

export const yearStartIso = (year: number) => `${year}-01-01`;
export const yearEndIso = (year: number) => `${year}-12-31`;
export const yearStartDate = (year: number) => new Date(year, 0, 1);

/** Entries whose ISO date (YYYY-MM-DD) falls inside the given year. */
export const inYear = (date: string, year: number) => date.startsWith(`${year}-`);

export const sumYear = <T extends { date: string; count: number }>(entries: T[], year: number) =>
  entries.reduce((sum, e) => (inYear(e.date, year) ? sum + (Number(e.count) || 0) : sum), 0);
