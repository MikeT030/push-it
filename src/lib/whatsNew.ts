/** Rules for the "What's new" feature teaser. Only the admin demo uses them so far; nothing shows it to real users yet. */

/** Jan 1, 2027, 00:00 Europe/Berlin (CET, UTC+1). */
export const WHATS_NEW_FROM = "2026-12-31T23:00:00.000Z";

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

export const LOOP_MS = 4000;

/** Where the kettlebell preview is at `t` ms into its 4s loop. */
export const kettlebellLoopFrame = (t: number) => {
  const ms = ((t % LOOP_MS) + LOOP_MS) % LOOP_MS;
  const onKettlebell = ms >= 900 && ms < 3300;
  // One tap at 1900ms adds 6 minutes; the number counts up over about half a second.
  const minutes = ms < 1900 || ms >= 3700 ? 0 : Math.min(6, Math.floor((ms - 1900) / 90) + 1);
  const finger: "hidden" | "start" | "swiped" | "button" | "tap" =
    ms < 250 ? "hidden" : ms < 500 ? "start" : ms < 1300 ? "swiped" : ms < 1850 ? "button" : ms < 2050 ? "tap" : ms < 2500 ? "button" : "hidden";
  return { tab: onKettlebell ? ("kettlebell" as const) : ("pushups" as const), minutes, finger };
};
