import { useSyncExternalStore } from "react";
import { calendarYearSnapshot, subscribeCalendarYear } from "@/lib/calendarYearStore";

/** Current calendar year that updates when the app resumes or crosses midnight. */
export const useCalendarYear = () => {
  // Read the clock for every snapshot, including retained pages after midnight/HMR.
  // Per-hook state can let the route guard and a newly mounted page disagree.
  return useSyncExternalStore(subscribeCalendarYear, calendarYearSnapshot, calendarYearSnapshot);
};
