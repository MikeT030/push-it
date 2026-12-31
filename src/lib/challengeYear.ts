/** Shared calendar-year boundaries for the yearly push-up challenge. */
export const challengeYear = (now = new Date()) => Number(new Intl.DateTimeFormat("en", {
  timeZone: "Europe/Berlin", year: "numeric",
}).format(now));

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
