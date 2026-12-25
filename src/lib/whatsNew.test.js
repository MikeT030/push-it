import { describe, expect, test } from "bun:test";
import { saveTeaserTheme, finishTeaserTheme, themePreviewAt, TEASER_THEMES, KETTLEBELL_PREVIEW_WEEK, LOOP_MS, kettlebellLoopFrame, moveStep, shouldShowWhatsNew, teaserSwipe } from "./whatsNew";

describe("theme preview and completion", () => {
  test("completion saves an explicit choice but never replaces a preference without a tap", async () => {
    const saved = [];
    const save = async (theme) => { saved.push(theme); };
    await saveTeaserTheme(null, save);
    expect(saved).toEqual([]);
    await saveTeaserTheme("frost", save);
    expect(saved).toEqual(["frost"]);
  });
  test("failed theme persistence rejects completion", async () => {
    await expect(saveTeaserTheme("midnight", async () => { throw new Error("save failed"); })).rejects.toThrow("save failed");
  });
  test("cycles Classic, Midnight, Frost every two seconds", () => {
    expect(TEASER_THEMES).toEqual(["classic", "midnight", "frost"]);
    expect([0, 1999, 2000, 3999, 4000, 5999, 6000].map((t) => themePreviewAt(t, null)))
      .toEqual(["classic", "classic", "midnight", "midnight", "frost", "frost", "classic"]);
  });
  test("a tap holds any of the three themes instead of cycling", () => {
    for (const theme of TEASER_THEMES) {
      expect(themePreviewAt(0, theme)).toBe(theme);
      expect(themePreviewAt(8000, theme)).toBe(theme);
      expect(finishTeaserTheme(theme, "classic")).toBe(theme);
    }
  });
  test("no tap preserves the visible theme on completion", () => {
    for (const theme of TEASER_THEMES) expect(finishTeaserTheme(null, theme)).toBe(theme);
  });
});

describe("shouldShowWhatsNew", () => {
  test("shows from Dec 25, 2026, 00:00 Europe/Berlin, including admins", () => {
    expect(shouldShowWhatsNew(new Date("2026-12-24T22:59:00Z"), false)).toBe(false);
    expect(shouldShowWhatsNew(new Date("2026-12-24T23:00:00Z"), false)).toBe(true);
    expect(shouldShowWhatsNew(new Date("2026-12-25T00:01:00Z"), false)).toBe(true);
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
  test("rests for one second then swipes and pauses on Kettlebell", () => {
    expect(LOOP_MS).toBe(9000);
    expect(kettlebellLoopFrame(0)).toMatchObject({ tab: "pushups", minutes: 0, finger: "hidden", phase: "rest", scroll: 0 });
    expect(kettlebellLoopFrame(999).tab).toBe("pushups");
    expect(kettlebellLoopFrame(1000)).toMatchObject({ tab: "kettlebell", phase: "swipe" });
    expect(kettlebellLoopFrame(2000)).toMatchObject({ phase: "daily-pause", minutes: 0 });
    expect(kettlebellLoopFrame(2799).minutes).toBe(0);
  });
  test("one tap counts from zero to six during 2.8–3.6 seconds", () => {
    expect(kettlebellLoopFrame(2800)).toMatchObject({ finger: "tap", minutes: 0, phase: "tap" });
    expect(kettlebellLoopFrame(3200).minutes).toBe(3);
    expect(kettlebellLoopFrame(3600)).toMatchObject({ minutes: 6, phase: "logged-pause", scroll: 0 });
    expect(kettlebellLoopFrame(4199).scroll).toBe(0);
  });
  test("scrolls down 4.2–5.2s, grows bars 5.2–7.2s and pauses", () => {
    expect(kettlebellLoopFrame(4200)).toMatchObject({ phase: "scroll-down", scroll: 0, weekly: false });
    expect(kettlebellLoopFrame(4700).scroll).toBeCloseTo(0.5);
    expect(kettlebellLoopFrame(5200)).toMatchObject({ phase: "bars", scroll: 1, weekly: true });
    expect(kettlebellLoopFrame(7200)).toMatchObject({ phase: "weekly-pause", scroll: 1, weekly: true });
    expect(kettlebellLoopFrame(7999).scroll).toBe(1);
  });
  test("returns to Daily and Push-ups, then resets after nine seconds", () => {
    expect(kettlebellLoopFrame(8000)).toMatchObject({ phase: "return", scroll: 1 });
    expect(kettlebellLoopFrame(8300).scroll).toBeCloseTo(0.5);
    expect(kettlebellLoopFrame(8400).tab).toBe("pushups");
    expect(kettlebellLoopFrame(8600)).toMatchObject({ scroll: 0, weekly: false });
    expect(kettlebellLoopFrame(9000)).toEqual(kettlebellLoopFrame(0));
    expect(kettlebellLoopFrame(12600).minutes).toBe(6);
  });
  test("fixed example week has Friday above the eighteen-minute target and today at six", () => {
    expect(KETTLEBELL_PREVIEW_WEEK).toEqual([18, 0, 18, 0, 24, 6, 0]);
    expect(KETTLEBELL_PREVIEW_WEEK[4] / 18 * 100).toBeCloseTo(133.33, 2);
    expect(KETTLEBELL_PREVIEW_WEEK[5]).toBe(6);
  });
});
