import { challengeToday, challengeYear, yearStartDate } from "./challengeYear";
import { differenceInCalendarDays } from "date-fns";
export type PageLayout = "classic" | "new";
export interface PageLayoutSettings { global_layout: PageLayout; admin_preview: boolean }
/** Fail closed to Classic until both the setting and role are known. */
export function resolvePageLayout(settings: PageLayoutSettings | null | undefined, isAdmin: boolean, ready = true): PageLayout {
  if (!ready || !settings) return "classic";
  return settings.global_layout === "new" || (isAdmin && settings.admin_preview) ? "new" : "classic";
}
export function avatarOverflow(total: number, shown: number) { return total > shown ? `+${total - shown}` : ""; }
export function activityLabel(count: number, total: number, kettlebell = false) {
  return `${count} of ${total} already ${kettlebell ? "trained" : "pushed"} today`;
}
export function nextVisibleDiscipline(mode: "pushups" | "combined" | "kettlebell", dx: number, dy: number) {
  if (Math.abs(dx) <= 50 || Math.abs(dx) <= Math.abs(dy) * 2) return mode === "combined" ? "pushups" : mode;
  return dx < 0 ? "kettlebell" : "pushups";
}

/** Count positive activity for this exact date, deduplicated by member. */
export function activeMembersToday<T extends { id: string }>(profiles: T[], entries: {user_id:string;date:string;count?:number;minutes?:number}[], date:string): T[] {
  const ids=new Set(entries.filter(e=>e.date===date && (e.minutes ?? e.count ?? 0)>0).map(e=>e.user_id));
  return profiles.filter(p=>ids.has(p.id));
}
/** Header only; share the existing Berlin challenge-year boundaries. */
export function challengeDayLabel(now=new Date()) {
  const year=challengeYear(now),today=challengeToday(now);
  return {day:differenceInCalendarDays(today,yearStartDate(year))+1,total:differenceInCalendarDays(new Date(year+1,0,1),yearStartDate(year))};
}
