# Demo bars: tier colors and discipline segments

Scope: only the admin "Demo – Disciplines" and "Demo – We Push" sections. Production charts (WeeklyBarChart, DailyGroupOverview) stay untouched.

## What changes for you
- All demo bars drop the purple-for-push-ups / teal-for-kettlebell coloring and use the intensity tier colors instead, with the same grow animation, tier bands, boundary dots, final sweep and flame at 401%+.
- One tier palette for all demo bars: Teal #0ABAB5 (up to 100%), Purple #7036FF (101–200%), Magenta #BA25D8 (201–300%), Red #FF2C2C (301–400%), Orange #FF8C00 + flame (401%+), Grey #3B404F when empty.
- Combined tab: the tier color comes from combined PU vs. the combined target. Push-ups sit at the bottom (vertical bars) or left (horizontal bars), kettlebell on top/right, separated by a 2px gap. At the switch between disciplines a small kettlebell icon replaces the dot (also when it lands on a tier boundary). Gap and icon are revealed together with the bar animation.
- Tapping a combined bar shows a small tooltip, e.g. "120 PU + 18 min Kettlebell = 300 PU".
- Push-ups or Kettlebell tab: one plain bar, no gap or icon, colored by % of that discipline's own target (e.g. 18 kettlebell min = 100%).
- The purple/teal discipline legend in the We Push demo is removed.

Bars affected: Disciplines Weekly bars, We Push Daily member bars, We Push Weekly bars.

## Technical details
- `src/lib/demoDisciplineConfig.ts`: `DEMO_DISCIPLINES = [{ id: "pushups", name: "Push-ups", unit: "PU", puPerUnit: 1, icon: null, order: 0 }, { id: "kettlebell", name: "Kettlebell", unit: "min", puPerUnit: 10, icon: kettlebell asset, order: 1 }]`, `DEMO_TIER_PALETTE`, pure helpers: `tierColor(pct)`, `tierStops`, `tierBoundaries(pct)`, `sweepColors(pct)`, `buildSegments(values, factor)` → `[{ disciplineId, pu }]` in config order, `segmentBoundaries(segments)` (cumulative % positions, icon replaces coinciding tier dot), `segmentTooltip(segments)`.
- The shared admin "PU per kettlebell min" factor still overrides `puPerUnit` for kettlebell at runtime.
- `src/components/admin/disciplines/DemoTierBar.tsx`: `DemoVerticalTierBar` and `DemoHorizontalTierBar` taking `segments`, `target`, `max`; recreate the production tier gradient/clip-path animation in demo code (production `WeeklyBarChart` reads live counter data, so it cannot be reused in the sandbox). Gaps drawn as transparent 2px cuts inside the clipped layer so they animate with the bar; tooltip via existing Popover.
- Wire into `DemoDisciplines.tsx` (single discipline → one segment) and `DemoWePush.tsx` (replace `StackedMemberBar` and weekly bar markup; remove `Legend`).
- Tests in `src/lib/demoDisciplineConfig.test.js`: tier thresholds, segment order, boundary/icon positions, tooltip text, single-discipline % uses own target.
- Verify at 375px as admin: tier colors, gap, icon, tooltip, no live data requests.
