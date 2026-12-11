# Kettlebell rounds sandbox (admin only)

A new section at the bottom of the admin page, "Kettlebell Rounds (Sandbox)", that lets you try kettlebell logging without touching real users, push-ups or screens.

## 1. Demo settings panel
- "Kettlebell conversion factor" number input (default 40 PU per round).
- "Daily target" number input (default 111 PU).
- "Load sample week": Mon 120 PU, Tue 80 PU + 1 round, Wed 0 PU + 3 rounds, Thu 120 PU (current week).
- "Reset demo data": clears everything back to empty.
- Changing either number instantly recalculates both cards below.

## 2. Demo Daily – Kettlebell card
- Same look as the existing Today card (progress ring, PUSH IT button, minus button).
- The round button right of PUSH IT becomes "+1 Round" with the kettlebell icon; a small minus beside it removes a round (long press also removes one).
- Big Today number = push-ups + rounds × factor; small line below: "X push-ups + Y rounds".
- Ring % = combined total ÷ daily target, using the usual teal/purple/magenta/flame colours.
- Toast: "1 kettlebell round recorded (+40 PU)".

## 3. Demo Weekly – Kettlebell card
- Same design as the Weekly card: week selector chips, "X PU logged", "Y% of Z target" (Z = daily target × 7).
- Stacked bars: push-ups in the existing purple gradient, kettlebell part in teal; combined total on top.
- Legend: Push-ups / Kettlebell.
- Daily list: combined total on the right, secondary line like "80 PU + 1 round".

## Technical details
- New `src/lib/kettlebellDemo.ts`: single `DEFAULT_KETTLEBELL_FACTOR = 40` constant plus pure helpers (`combinedPU`, `weeklyTarget`, `formatBreakdown`) with a small vitest test.
- New demo store `src/hooks/useKettlebellDemoStore.ts` (React state, keyed by date: `{ pushUps, rounds }`), shared by both cards; no Supabase reads or writes.
- New components `KettlebellDemoSettings`, `KettlebellDemoDaily`, `KettlebellDemoWeekly` that reuse `ProgressRing`, `card-glass` styles and the existing kettlebell asset; the real `DailySection` and `WeeklyOverview` stay unchanged.
- Mounted only inside `AdminPage`, which already blocks non-admins via `useIsAdmin`.
- Demo data lives in memory only (lost on reload).
