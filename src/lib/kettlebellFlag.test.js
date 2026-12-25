import { describe, expect, test } from "bun:test";
import {
  effectiveState, kettlebellAccess, statusLine, teaserButtonLabel, teaserMessage, isTabSwipe, toBerlinInput, fromBerlinInput,
} from "./kettlebellFlag";

const TEASER = "2026-12-24T23:00:00.000Z"; // Dec 25, 00:00 Europe/Berlin
const LIVE = "2026-12-31T23:00:00.000Z"; // Jan 1, 00:00 Europe/Berlin
const flag = (manual_state, teaser_from = TEASER, live_from = LIVE) => ({ manual_state, teaser_from, live_from });
const before = new Date("2026-12-20T12:00:00Z");
const inTeaser = new Date("2026-12-26T12:00:00Z");
const afterLive = new Date("2027-01-01T00:30:00Z");

describe("kettlebell switch", () => {
  test("before both dates the manual state applies", () => {
    expect(effectiveState(flag("admin"), before)).toBe("admin");
    expect(effectiveState(flag("live"), before)).toBe("live");
  });
  test("Teaser from passed → teaser; Live from passed → live", () => {
    expect(effectiveState(flag("admin"), inTeaser)).toBe("teaser");
    expect(effectiveState(flag("admin"), afterLive)).toBe("live");
    expect(effectiveState(flag("admin"), new Date(LIVE))).toBe("live");
  });
  test("manual off overrides the schedule", () => {
    expect(effectiveState(flag("off"), inTeaser)).toBe("off");
    expect(effectiveState(flag("off"), afterLive)).toBe("off");
  });
  test("cleared dates leave the manual state in charge", () => {
    expect(effectiveState(flag("admin", null, null), afterLive)).toBe("admin");
    expect(effectiveState(flag("admin", null, LIVE), inTeaser)).toBe("admin");
  });
  test("a missing setting counts as off", () => {
    expect(effectiveState(null, before)).toBe("off");
  });

  test("admins always have full access; others only when live, preview in teaser", () => {
    for (const s of ["off", "admin", "teaser", "live"]) expect(kettlebellAccess(s, true)).toBe("full");
    expect(kettlebellAccess("off", false)).toBe("none");
    expect(kettlebellAccess("admin", false)).toBe("none");
    expect(kettlebellAccess("teaser", false)).toBe("teaser");
    expect(kettlebellAccess("live", false)).toBe("full");
  });

  test("status line shows the effective state and the schedule in Berlin time", () => {
    expect(statusLine(flag("admin"), before)).toBe("Effective now: Admin only · Teaser starts Dec 25, 00:00 · Live starts Jan 1, 00:00");
    expect(statusLine(flag("off"), afterLive)).toBe("Effective now: Off · manual off overrides the schedule");
    expect(statusLine(flag("admin", null, null), before)).toBe("Effective now: Admin only");
  });

  test("regular-user admin preview follows rollout without changing normal admin access", () => {
    expect(kettlebellAccess("teaser", true, true)).toBe("teaser");
    expect(kettlebellAccess("off", true, true)).toBe("none");
    expect(kettlebellAccess("admin", true, true)).toBe("none");
    expect(kettlebellAccess("live", true, true)).toBe("full");
    expect(kettlebellAccess("teaser", true, false)).toBe("full");
  });

  test("teaser texts take their date from Live from", () => {
    expect(teaserButtonLabel(LIVE)).toBe("Starting Jan 1");
    expect(teaserMessage(LIVE)).toBe("Kettlebell training starts January 1");
  });

  test("tab swipe needs more than 40px sideways and more sideways than vertical", () => {
    expect(isTabSwipe(0, 0)).toBe(false);
    expect(isTabSwipe(40, 0)).toBe(false);
    expect(isTabSwipe(41, 10)).toBe(true);
    expect(isTabSwipe(-60, 20)).toBe(true);
    expect(isTabSwipe(60, 80)).toBe(false);
  });

  test("Berlin date-time fields round-trip, in winter and summer", () => {
    expect(toBerlinInput(TEASER)).toBe("2026-12-25T00:00");
    expect(fromBerlinInput("2027-01-01T00:00")).toBe(LIVE);
    expect(fromBerlinInput("2027-07-01T00:00")).toBe("2027-06-30T22:00:00.000Z");
    expect(fromBerlinInput("")).toBe(null);
  });
});
