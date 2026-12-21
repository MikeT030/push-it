import { describe, expect, test } from "bun:test";
import { kettlebellLoopFrame, moveStep, shouldShowWhatsNew, teaserSwipe } from "./whatsNew";

describe("shouldShowWhatsNew", () => {
  test("shows from Jan 1, 2027, 00:00 Europe/Berlin, not a minute earlier", () => {
    expect(shouldShowWhatsNew(new Date("2026-12-31T22:59:00Z"), false)).toBe(false); // Dec 31, 23:59 Berlin
    expect(shouldShowWhatsNew(new Date("2026-12-31T23:00:00Z"), false)).toBe(true); // Jan 1, 00:00 Berlin
    expect(shouldShowWhatsNew(new Date("2027-03-10T08:00:00Z"), false)).toBe(true);
  });

  test("shows only once per person", () => {
    expect(shouldShowWhatsNew(new Date("2027-01-02T08:00:00Z"), true)).toBe(false);
  });
});

describe("teaser navigation", () => {
  test("swipe left goes on, swipe right goes back, short or vertical moves do nothing", () => {
    expect(teaserSwipe(-80, 10)).toBe("next");
    expect(teaserSwipe(80, -10)).toBe("back");
    expect(teaserSwipe(-30, 0)).toBe(null);
    expect(teaserSwipe(-60, 90)).toBe(null);
  });

  test("steps stay within the two pages", () => {
    expect(moveStep(0, "next")).toBe(1);
    expect(moveStep(1, "next")).toBe(1);
    expect(moveStep(1, "back")).toBe(0);
    expect(moveStep(0, "back")).toBe(0);
  });
});

describe("kettlebellLoopFrame", () => {
  test("starts on Push-ups at 0, taps once to 6 min on Kettlebell, then returns and loops", () => {
    expect(kettlebellLoopFrame(0)).toEqual({ tab: "pushups", minutes: 0, finger: "hidden" });
    expect(kettlebellLoopFrame(1500)).toMatchObject({ tab: "kettlebell", minutes: 0 });
    expect(kettlebellLoopFrame(1900)).toMatchObject({ tab: "kettlebell", finger: "tap" });
    expect(kettlebellLoopFrame(2800)).toMatchObject({ tab: "kettlebell", minutes: 6 });
    expect(kettlebellLoopFrame(3500).tab).toBe("pushups");
    expect(kettlebellLoopFrame(4000)).toEqual(kettlebellLoopFrame(0));
  });
});
