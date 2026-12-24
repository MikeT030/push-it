# Last workout on the Kettlebell Daily card

## Scope
Add the indicator only to the Daily card on the You Push Kettlebell tab. Leave the Push-ups card, admin demos, What's new previews, other cards, workout logging, and saved data unchanged.

## Appearance
- Keep Today centered in its current position, including its number, progress, and minutes/target line.
- Place Last workout at the top right, using the same alignment and label/value styling as Yesterday on the Push-ups card.
- Show the minutes value with a small min unit, plus a small muted date line beneath it.
- Check at 375px; use Last instead of Last workout only if necessary to prevent overlap. Do not shrink existing fonts.

## Content
- Read the most recent positive kettlebell day strictly before today. Never repeat today's workout.
- Yesterday for the previous calendar day; abbreviated weekday for 2–6 days ago; short date such as Dec 12 for 7+ days ago.
- Without a previous workout: – and No workout yet, with no min unit beside the dash.
- In teaser mode: – and Starts Jan 1, without reading workout history.

## Technical details
- The existing kettlebell entries read starts shortly before the current year. Add a separate, read-only latest-workout query, filtered to the signed-in user, positive minutes and dates before today, ordered newest first and limited to one row. This also finds older workouts without changing yearly calculations or the existing entries read.
- Use a small pure helper for the relative-date and empty/teaser presentation, using local calendar dates to avoid timezone shifts.
- Add an optional indicator to the shared Daily presentation, supplied only by the live Kettlebell tab. Render the same indicator in its teaser branch. Existing demos and teaser animations receive no new content.
- Reuse existing kettlebell query invalidation so the indicator stays current following logging or date changes. No schema or write changes are required.

## Verification
- Test today exclusion, latest positive selection, yesterday/weekday/short-date boundaries, prior-year workouts, and empty/teaser states.
- Exercise the live tab with simulated account data and blocked writes at 375px and desktop, including all three themes, empty and teaser states.
- Check for overlap with Today and its target line; confirm demos remain unchanged.
- Run the existing tests and check the latest app build results.
