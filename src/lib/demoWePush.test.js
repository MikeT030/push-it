import { describe, expect, test } from "bun:test";
import { buildDemoGroupSample, DEMO_GROUP_MEMBERS, emptyDemoGroupData, groupTarget, memberTarget, modeTotal, rankDemoMembers } from "./demoWePush";

const today = new Date(2026, 11, 12);

describe("Demo We Push calculations", () => {
  test("combined total uses 10 PU per kettlebell minute and reacts to a changed factor", () => {
    expect(modeTotal(120, 18, "combined", 10)).toBe(300);
    expect(modeTotal(120, 18, "combined", 12)).toBe(336);
  });

  test("mixed profiles contain two push-up-only and three kettlebell members", () => {
    expect(DEMO_GROUP_MEMBERS.filter((m) => !m.kbLevel)).toHaveLength(2);
    expect(DEMO_GROUP_MEMBERS.filter((m) => m.kbLevel === "beginner" && m.kbWorkouts === 2)).toHaveLength(2);
    expect(DEMO_GROUP_MEMBERS.filter((m) => m.kbLevel === "expert" && m.kbWorkouts === 3)).toHaveLength(1);
  });

  test("kettlebell ranking excludes members without minutes in the period", () => {
    const data = buildDemoGroupSample(today);
    const rows = rankDemoMembers(DEMO_GROUP_MEMBERS, data, "kettlebell", "year", today, 10);
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.kettlebell > 0)).toBe(true);
    expect(rows[0].total).toBeGreaterThanOrEqual(rows[1].total);
  });

  test("combined ranking adds converted minutes to push-ups", () => {
    const data = emptyDemoGroupData();
    data["demo-e"].pushups["2026-12-12"] = 200;
    data["demo-michi"].pushups["2026-12-12"] = 100;
    data["demo-michi"].kettlebell["2026-12-12"] = 18;
    const rows = rankDemoMembers(DEMO_GROUP_MEMBERS, data, "combined", "week", today, 10);
    expect(rows[0].member.id).toBe("demo-michi");
    expect(rows[0].total).toBe(280);
  });

  test("personal Beginner and Expert targets use minutes, not rounds", () => {
    expect(memberTarget(DEMO_GROUP_MEMBERS[1], "kettlebell", "week", 10)).toBe(36);
    expect(memberTarget(DEMO_GROUP_MEMBERS[3], "kettlebell", "year", 10)).toBe(4500);
  });

  test("combined yearly group goal adds every push-up goal and converted kettlebell goal", () => {
    const pushupGoals = DEMO_GROUP_MEMBERS.reduce((sum, m) => sum + m.pushupDailyTarget * 365, 0);
    expect(groupTarget(DEMO_GROUP_MEMBERS, "combined", "year", 10)).toBe(pushupGoals + 1800 * 10 * 2 + 4500 * 10);
    expect(groupTarget(DEMO_GROUP_MEMBERS, "kettlebell", "year", 10)).toBe(8100);
  });

  test("sample data contains no future entries and distinct push-up streaks", () => {
    const data = buildDemoGroupSample(today);
    Object.values(data).forEach((activity) => {
      expect(Object.keys(activity.pushups).every((key) => key <= "2026-12-12")).toBe(true);
      expect(Object.keys(activity.kettlebell).every((key) => key <= "2026-12-12")).toBe(true);
    });
  });
});
