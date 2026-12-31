import { challengeYear } from "./challengeYear";

export const calendarYearSnapshot = () => challengeYear();

/** Clock notifications are shared in meaning; snapshots always read Berlin now. */
export const subscribeCalendarYear = (notify: () => void) => {
  const id = window.setInterval(notify, 60_000);
  document.addEventListener("visibilitychange", notify);
  window.addEventListener("focus", notify);
  return () => {
    window.clearInterval(id);
    document.removeEventListener("visibilitychange", notify);
    window.removeEventListener("focus", notify);
  };
};