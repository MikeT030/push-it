# Plan: Demo – Disciplines

## What you will see

A new **Demo – Disciplines** section in the existing admin page, with its own date header, compact demo controls, Push-ups/Kettlebell tabs, and sandbox copies of the Daily, Calendar, Weekly, and Yearly cards.

- **Push-ups:** the existing +10/−10 tapping behavior, PUSH IT ring, 111 PU daily target, and a yearly goal derived from that target.
- **Kettlebell:** +1/−1 round, PUMP IT ring, 6 rounds weekly target (2 sessions × 3 rounds), and 300 rounds yearly goal. The session ring uses 3 rounds as its daily target.
- **Calendar:** three-day horizontal strip and expandable month calendar, using only the selected demo discipline's entries.
- **Weekly:** existing week-chip, summary, animated bar chart, and expandable daily-list patterns. Push-ups use 7 × the configured daily target; kettlebells use the configured weekly round target.
- **Yearly:** Completed / Remaining / Goal, progress, day-of-year, pace, and projected goal date, calculated from demo entries only.
- **Combined metric:** both tabs show today, selected-week, and yearly push-up equivalents using one configurable conversion factor (default 60 PU per round).

## Demo controls and data

- **Load sample data** creates deterministic, realistic entries for the current and previous Monday–Sunday weeks: roughly 110–120 push-ups per day and 3 kettlebell rounds on 2–3 days per week, without future entries.
- **Reset demo data** clears both disciplines and returns the view to zeroes.
- Numeric controls update the conversion factor, kettlebell weekly target, and push-up daily target immediately.
- State lives only in the new demo component while the admin page is open. No local storage, backend calls, production entries, or production mutations.

## Interaction details

- Teal segmented tabs sit below the date header and above the Daily card.
- Swiping horizontally across the Daily card slides between two full-width panels and snaps to the selected discipline; the tabs stay synchronized.
- Vertical scrolling wins unless horizontal movement is at least twice vertical movement and passes a small distance threshold.
- Gestures beginning inside the calendar strip or week chips are excluded through the existing `data-horizontal-scroll` convention.
- Buttons and inputs remain usable without being mistaken for swipes.
- Layout and labels are checked at 375px as well as desktop width.

## Implementation

- Add demo-only components under `src/components/admin/disciplines/` and pure calculation/sample-data helpers under `src/lib/`.
- Reuse `ProgressRing`, existing button/input primitives, progress icons, glass cards, chart styling, and animation patterns. Add only an optional button-label prop to `ProgressRing`, defaulting to the current “Push it.”
- Keep live-data hooks (`usePushUpData`, `useCounterActivities`, group queries) out of every new demo component.
- Mount the new section from `AdminPage`; the existing admin gate remains the only access path. No routes, tables, migrations, production pages, or production data logic change.

## Verification

- Add focused tests for round conversion, +1/−1 bounds, push-up increments, weekly/yearly totals, configurable targets, sample-data shape, and projection behavior.
- Run those tests and inspect the preview build result.
- In the running app, sign in with an admin-capable test session, load sample data, switch both tabs, tap and decrement both counters, change all three settings, reset, exercise calendar/week controls, and check horizontal/vertical swipe behavior and 375px layout.
- Confirm the new demo creates no requests to push-up or counter-activity tables.
