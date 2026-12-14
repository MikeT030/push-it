// Demo-only discipline config and tier palette for the admin sandbox bars.
export type DemoDisciplineId = "pushups" | "kettlebell";
export interface DemoDisciplineConfig { id: DemoDisciplineId; name: string; unit: string; puPerUnit: number; icon: "kettlebell" | null; order: number }

export const DEMO_DISCIPLINES: DemoDisciplineConfig[] = [
  { id: "pushups", name: "Push-ups", unit: "PU", puPerUnit: 1, icon: null, order: 0 },
  { id: "kettlebell", name: "Kettlebell", unit: "min", puPerUnit: 10, icon: "kettlebell", order: 1 },
];

export const DEMO_TIER_PALETTE = { teal: "#0ABAB5", purple: "#7036FF", magenta: "#BA25D8", red: "#FF2C2C", orange: "#FF8C00", empty: "#3B404F" };
const TIERS = [DEMO_TIER_PALETTE.teal, DEMO_TIER_PALETTE.purple, DEMO_TIER_PALETTE.magenta, DEMO_TIER_PALETTE.red, DEMO_TIER_PALETTE.orange];

export interface DemoSegment { disciplineId: DemoDisciplineId; pu: number }

export const tierIndex = (pct: number) => (pct >= 401 ? 4 : pct >= 301 ? 3 : pct >= 201 ? 2 : pct >= 101 ? 1 : 0);
export const tierColor = (pct: number) => (pct <= 0 ? DEMO_TIER_PALETTE.empty : TIERS[tierIndex(pct)]);

/** Gradient stops (as % of bar length) so each tier band sits at its share of the bar. */
export const tierGradient = (pct: number, direction: "to right" | "to top") => {
  const denom = Math.max(pct, 1);
  const stops = TIERS.flatMap((c, i) => [`${c} ${((i * 100) / denom) * 100}%`, `${c} ${(((i + 1) * 100) / denom) * 100}%`]);
  return `linear-gradient(${direction}, ${stops.join(", ")})`;
};

/** Tier boundaries crossed by the bar, as position 0..100 along the bar. */
export const tierBoundaries = (pct: number) =>
  [100, 200, 300, 400].filter((x) => pct >= x + 1).map((x) => ({ pos: (x / pct) * 100, outer: TIERS[x / 100 - 1], inner: TIERS[x / 100] }));

export const sweepColors = (pct: number) => {
  const i = tierIndex(pct);
  return i === 0 ? null : { from: TIERS[i - 1], to: TIERS[i] };
};

const factorFor = (d: DemoDisciplineConfig, factor?: number) => (d.id === "kettlebell" && factor != null ? factor : d.puPerUnit);

/** Raw units per discipline → PU segments in config order, empty ones dropped. */
export const buildSegments = (units: Partial<Record<DemoDisciplineId, number>>, factor?: number): DemoSegment[] =>
  [...DEMO_DISCIPLINES].sort((a, b) => a.order - b.order)
    .map((d) => ({ disciplineId: d.id, pu: (units[d.id] ?? 0) * factorFor(d, factor) }))
    .filter((s) => s.pu > 0);

/** Positions (0..100 along the bar) where the next discipline starts. */
export const segmentBoundaries = (segments: DemoSegment[]) => {
  const total = segments.reduce((s, x) => s + x.pu, 0);
  let acc = 0;
  return segments.slice(0, -1).map((s, i) => {
    acc += s.pu;
    return { pos: total ? (acc / total) * 100 : 0, disciplineId: segments[i + 1].disciplineId };
  });
};

/** Tier dots that do not coincide with a discipline icon (icon wins). */
export const visibleTierDots = (pct: number, segments: DemoSegment[], tolerance = 6) => {
  const icons = segmentBoundaries(segments);
  return tierBoundaries(pct).filter((t) => !icons.some((b) => Math.abs(b.pos - t.pos) < tolerance));
};

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
export const segmentTooltip = (segments: DemoSegment[], factor?: number) => {
  const parts = segments.map((s) => {
    const d = DEMO_DISCIPLINES.find((x) => x.id === s.disciplineId)!;
    const units = s.pu / factorFor(d, factor);
    return d.unit === "PU" ? `${fmt(units)} PU` : `${fmt(units)} ${d.unit} ${d.name}`;
  });
  return `${parts.join(" + ")} = ${fmt(segments.reduce((a, s) => a + s.pu, 0))} PU`;
};

/** CSS mask cutting a 2px transparent gap at each discipline boundary. */
export const gapMask = (segments: DemoSegment[], direction: "to right" | "to top") => {
  const b = segmentBoundaries(segments);
  if (!b.length) return undefined;
  const stops = b.flatMap(({ pos }) => [`#000 calc(${pos}% - 1px)`, `transparent calc(${pos}% - 1px)`, `transparent calc(${pos}% + 1px)`, `#000 calc(${pos}% + 1px)`]);
  return `linear-gradient(${direction}, #000 0%, ${stops.join(", ")}, #000 100%)`;
};
