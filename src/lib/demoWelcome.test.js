import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { demoEoyDaily, isValidKbGoal, kbHoursPerYear, kbMinutesByYearEnd, secondaryLabel, summaryLine } from "./demoWelcome";

describe("Demo Welcome kettlebell goal", () => {
  test("end-of-year goal shows the daily estimate rounded up over remaining days", () => {
    expect(demoEoyDaily(18250, 365)).toBe(50);
    expect(demoEoyDaily(18250, 364)).toBe(51);
    expect(demoEoyDaily(0, 364)).toBe(0);
  });
  test("Admin Welcome opens local demo state, never the real goal-saving screen", () => {
    const admin = readFileSync(new URL("../pages/AdminPage.tsx", import.meta.url), "utf8");
    const demo = readFileSync(new URL("../components/admin/DemoWelcome.tsx", import.meta.url), "utf8");
    const welcomeSection = admin.split("{/* Welcome */}")[1].split("{/* Past Challenges */}")[0];
    expect(welcomeSection).toContain("onClick={() => setWelcomeDemoOpen(true)}");
    expect(welcomeSection).toContain("<DemoWelcome />");
    expect(welcomeSection).not.toContain("navigate(");
    expect(demo).not.toMatch(/import[^;]*(?:WelcomeShell|integrations\/supabase|AuthContext|react-router)/);
    expect(demo).not.toMatch(/\.(?:rpc|from|invoke)\(/);
  });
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
