import { describe, expect, test } from "bun:test";
import { buildSegments, segmentBoundaries, segmentTooltip, tierColor, visibleTierDots } from "./demoDisciplineConfig";

describe("demo discipline bars", () => {
  test("tier palette thresholds", () => {
    expect(tierColor(0)).toBe("#3B404F");
    expect(tierColor(100)).toBe("#0ABAB5");
    expect(tierColor(150)).toBe("#7036FF");
    expect(tierColor(250)).toBe("#BA25D8");
    expect(tierColor(350)).toBe("#FF2C2C");
    expect(tierColor(401)).toBe("#FF8C00");
  });
  test("segments in config order, kettlebell converted with factor", () => {
    expect(buildSegments({ kettlebell: 18, pushups: 120 }, 10)).toEqual([{ disciplineId: "pushups", pu: 120 }, { disciplineId: "kettlebell", pu: 180 }]);
    expect(buildSegments({ pushups: 0, kettlebell: 6 })).toEqual([{ disciplineId: "kettlebell", pu: 60 }]);
  });
  test("boundary position and tooltip", () => {
    const s = buildSegments({ pushups: 120, kettlebell: 18 }, 10);
    expect(segmentBoundaries(s)).toEqual([{ pos: 40, disciplineId: "kettlebell" }]);
    expect(segmentTooltip(s, 10)).toBe("120 PU + 18 min Kettlebell = 300 PU");
  });
  test("icon replaces coinciding tier dot", () => {
    const s = buildSegments({ pushups: 100, kettlebell: 10 }, 10); // 200 PU, boundary at 50%
    expect(visibleTierDots(200.5, s)).toEqual([]); // 100% dot at ~50% hidden by icon; 200% not crossed yet
    expect(visibleTierDots(250, s).map((d) => Math.round(d.pos))).toEqual([40, 80]); // dots away from the icon stay
  });
  test("single discipline uses its own target", () => {
    expect(tierColor((18 / 18) * 100)).toBe("#0ABAB5");
    expect(tierColor((36 / 18) * 100)).toBe("#7036FF");
  });
});
