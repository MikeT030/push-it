import { describe, expect, test } from "bun:test";
import { isValidKbGoal, kbHoursPerYear, kbMinutesByYearEnd, secondaryLabel, summaryLine } from "./demoWelcome";

describe("Demo Welcome kettlebell goal", () => {
  test("rest-of-year minutes = minutes per week × remaining days ÷ 7, rounded", () => {
    expect(kbMinutesByYearEnd(36, 16)).toBe(82);
    expect(kbMinutesByYearEnd(18, 365)).toBe(939);
    expect(kbMinutesByYearEnd(54, 7)).toBe(54);
  });

  test("full-year hours = minutes per week × 52 ÷ 60, whole hours", () => {
    expect(kbHoursPerYear(18)).toBe(16);
    expect(kbHoursPerYear(36)).toBe(31);
    expect(kbHoursPerYear(54)).toBe(47);
    expect(kbHoursPerYear(72)).toBe(62);
  });

  test("custom weekly goal needs at least 18 minutes", () => {
    expect(isValidKbGoal(17)).toBe(false);
    expect(isValidKbGoal(0)).toBe(false);
    expect(isValidKbGoal(18)).toBe(true);
  });

  test("secondary button label depends on whether a push-up goal is chosen", () => {
    expect(secondaryLabel(true)).toBe("Confirm & add kettlebell");
    expect(secondaryLabel(false)).toBe("Kettlebell only");
  });

  test("summary lists only the goals that are set", () => {
    expect(summaryLine({ pushupsPerDay: 82, kbMinPerWeek: 36 })).toBe("Push-ups: 82 / day · Kettlebell: 36 min / week");
    expect(summaryLine({ pushupsPerDay: 82, kbMinPerWeek: null })).toBe("Push-ups: 82 / day");
    expect(summaryLine({ pushupsPerDay: null, kbMinPerWeek: 18 })).toBe("Kettlebell: 18 min / week");
  });
});
