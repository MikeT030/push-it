/** Shared calendar-year boundaries for the yearly push-up challenge. */
export const yearStartIso = (year: number) => `${year}-01-01`;
export const yearEndIso = (year: number) => `${year}-12-31`;
export const yearStartDate = (year: number) => new Date(year, 0, 1);

/** Entries whose ISO date (YYYY-MM-DD) falls inside the given year. */
export const inYear = (date: string, year: number) => date.startsWith(`${year}-`);

export const sumYear = <T extends { date: string; count: number }>(entries: T[], year: number) =>
  entries.reduce((sum, e) => (inYear(e.date, year) ? sum + (Number(e.count) || 0) : sum), 0);
