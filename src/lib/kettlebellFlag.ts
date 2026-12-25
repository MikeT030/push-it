/** Kettlebell rollout switch: pure rules shared by the app and mirrored by the database helpers. */
export type KbFlagState = "off" | "admin" | "teaser" | "live";
export type KbAccess = "none" | "teaser" | "full";
export interface KbFlag { manual_state: KbFlagState; teaser_from: string | null; live_from: string | null }

export const KB_FLAG_STATES: KbFlagState[] = ["off", "admin", "teaser", "live"];
export const KB_STATE_LABEL: Record<KbFlagState, string> = { off: "Off", admin: "Admin only", teaser: "Teaser", live: "Live" };
const TZ = "Europe/Berlin";

const passed = (iso: string | null, now: Date) => !!iso && new Date(iso).getTime() <= now.getTime();

/** Manual "off" wins; then Live from; then Teaser from; otherwise the manual state. */
export const effectiveState = (flag: KbFlag | null | undefined, now: Date): KbFlagState => {
  if (!flag || flag.manual_state === "off") return "off";
  if (passed(flag.live_from, now)) return "live";
  if (passed(flag.teaser_from, now)) return "teaser";
  return flag.manual_state;
};

/** Admins always have full access; everyone else only once it is live, and a preview in teaser. */
export const kettlebellAccess = (state: KbFlagState, isAdmin: boolean, previewAsRegular = false): KbAccess =>
  (isAdmin && !previewAsRegular) || state === "live" ? "full" : state === "teaser" ? "teaser" : "none";

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: TZ, ...opts }).format(new Date(iso));

/** "Dec 25, 00:00" in Europe/Berlin. */
export const formatBerlin = (iso: string) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(iso)).map((x) => [x.type, x.value]),
  );
  return `${p.month} ${p.day}, ${p.hour}:${p.minute}`;
};

export const statusLine = (flag: KbFlag | null | undefined, now: Date) => {
  const head = `Effective now: ${KB_STATE_LABEL[effectiveState(flag, now)]}`;
  if (!flag) return head;
  if (flag.manual_state === "off") return `${head} · manual off overrides the schedule`;
  const part = (name: string, iso: string | null) =>
    iso ? `${name} ${passed(iso, now) ? "started" : "starts"} ${formatBerlin(iso)}` : null;
  return [head, part("Teaser", flag.teaser_from), part("Live", flag.live_from)].filter(Boolean).join(" · ");
};

export const teaserButtonLabel = (liveFrom: string | null) =>
  liveFrom ? `Starting ${fmt(liveFrom, { month: "short", day: "numeric" })}` : "Coming soon";

export const teaserMessage = (liveFrom: string | null) =>
  liveFrom ? `Kettlebell training starts ${fmt(liveFrom, { month: "long", day: "numeric" })}` : "Kettlebell training is coming soon";

/** A tab swipe needs more than 40px sideways and more sideways than vertical movement. */
export const isTabSwipe = (dx: number, dy: number) => Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy);

/** ISO instant -> "yyyy-MM-ddTHH:mm" wall time in Europe/Berlin (for datetime-local inputs). */
export const toBerlinInput = (iso: string | null) => {
  if (!iso) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(iso)).map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};

/** Europe/Berlin wall time "yyyy-MM-ddTHH:mm" -> ISO instant, or null when empty/invalid. */
export const fromBerlinInput = (value: string): string | null => {
  const wall = Date.parse(`${value.slice(0, 16)}:00Z`);
  if (!value || Number.isNaN(wall)) return null;
  const offsetAt = (t: number) => Date.parse(`${toBerlinInput(new Date(t).toISOString())}:00Z`) - t;
  let utc = wall - offsetAt(wall);
  utc = wall - offsetAt(utc);
  return new Date(utc).toISOString();
};
