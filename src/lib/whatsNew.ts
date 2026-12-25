/** Shared rules for the live announcement and the independent admin demo. */

/** Dec 25, 2026, 00:00 Europe/Berlin (CET, UTC+1). */
export const WHATS_NEW_FROM = "2026-12-24T23:00:00.000Z";
export const WHATS_NEW_ID = "kettlebell-and-themes-2026";

export const WHATS_NEW_STEPS = 2;

/** The teaser shows once: on the first app open on or after the start, if this person has not seen it. */
export const shouldShowWhatsNew = (now: Date, seen: boolean) =>
  !seen && now.getTime() >= new Date(WHATS_NEW_FROM).getTime();

/** A sideways swipe moves between steps: left goes on, right goes back; mostly vertical or short moves do nothing. */
export const teaserSwipe = (dx: number, dy: number): "next" | "back" | null =>
  Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "next" : "back") : null;

/** Step after an action, kept inside the two steps. */
export const moveStep = (step: number, action: "next" | "back") =>
  Math.min(WHATS_NEW_STEPS - 1, Math.max(0, step + (action === "next" ? 1 : -1)));

/** Themes the teaser offers in step 2. */
export const TEASER_THEMES = ["classic", "midnight", "frost"] as const;
export type TeaserTheme = (typeof TEASER_THEMES)[number];

/** Automatic preview never changes the choice; a tap holds its theme indefinitely. */
export const themePreviewAt = (elapsed: number, picked: TeaserTheme | null) =>
  picked ?? TEASER_THEMES[((Math.floor(elapsed / 2000) % 3) + 3) % 3];

/** Finishing without a tap keeps the currently displayed theme. */
export const finishTeaserTheme = (picked: TeaserTheme | null, current: TeaserTheme) => picked ?? current;

/** Only an explicit choice is persisted; a failed save leaves completion to the caller. */
export const saveTeaserTheme = async (picked: TeaserTheme | null, save: (theme: TeaserTheme) => Promise<unknown>) => {
  if (picked) await save(picked);
};

export const LOOP_MS = 9000;

/** A fixed illustrative week; Saturday is the preview's "today", never live account data. */
export const KETTLEBELL_PREVIEW_WEEK = [18, 0, 18, 0, 24, 6, 0] as const;

const ease = (p: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, p)))) / 2;

/** Where step one's calm nine-second Daily-to-Weekly preview is at t milliseconds. */
export const kettlebellLoopFrame = (t: number) => {
  const ms = ((t % LOOP_MS) + LOOP_MS) % LOOP_MS;
  const onKettlebell = ms >= 1000 && ms < 8400;
  const minutes = ms < 2800 ? 0 : Math.min(6, Math.floor(((ms - 2800) / 800) * 6));
  const scroll = ms < 4200 ? 0 : ms < 5200 ? ease((ms - 4200) / 1000) : ms < 8000 ? 1 : 1 - ease((ms - 8000) / 600);
  const weekly = ms >= 5200 && ms < 8600;
  const phase = ms < 1000 ? "rest" : ms < 2000 ? "swipe" : ms < 2800 ? "daily-pause" : ms < 3600 ? "tap" : ms < 4200 ? "logged-pause" : ms < 5200 ? "scroll-down" : ms < 7200 ? "bars" : ms < 8000 ? "weekly-pause" : "return";
  const finger: "hidden" | "start" | "swiped" | "button" | "tap" =
    ms < 1000 ? "hidden" : ms < 1100 ? "start" : ms < 1800 ? "swiped" : ms < 2650 ? "hidden" : ms < 2800 ? "button" : ms < 3000 ? "tap" : ms < 3300 ? "button" : "hidden";
  return { tab: onKettlebell ? ("kettlebell" as const) : ("pushups" as const), minutes, finger, scroll, weekly, phase };
};
