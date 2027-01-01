# Kettlebell option wording and hierarchy

## Scope
Update the kettlebell goal option cards in the real Welcome flow, Recalibrate Your Goal, and the Admin Demo Welcome. Leave all other screens and all saved values unchanged.

## Changes
1. On preset cards, promote the workout schedule to the large main line: **2** workouts × 18 min, **3** workouts × 18 min, and **3** workouts × 24 min. Put 36, 54, or 72 min / week in the small muted subline.
2. Replace the yearly-minute label on the right with “≈ **100** workouts / by Dec 31” or “≈ **150** workouts / by Dec 31”. Only the number is bold; the surrounding words stay muted. Keep the existing two-sided layout, text sizes, spacing, colors, selection styles, and buttons.
3. Derive the displayed workout count by rounding the already-calculated yearly minutes divided by minutes per workout. Do not replace or change any target calculation.
4. Apply the same wording to Admin Demo Welcome's existing preset cards without adding or removing options. Its existing remaining-year projection differs from the live 50-week target; retain that calculation and convert only its displayed minutes to workouts. Keep its additional hours reference unchanged.
5. The custom option exists only in Admin Demo Welcome. Keep its input in minutes per week and its validation unchanged; change its right-hand projection to rounded existing projected minutes ÷ 18 workouts by Dec 31. Do not reinterpret the input as a workout count.

## Safeguards
- No changes to goals, calculations, stored values, workout logging, minutes elsewhere, archives, or leaderboard behavior.
- No changes to the push-up options or the demo summary.
- The uploaded wireframe is a visual reference, not an image to embed in the app.

## Verification
- Check all live options display the expected 100 / 150 / 150 workout projections using existing yearly-minute targets.
- Keep a small test for the display-only rounding conversion.
- Check Welcome, Recalibrate, and Demo Welcome, including custom input, without saving real goals.
- Check phone and desktop layouts, all three themes, unchanged selection behavior, existing tests, and the final build check.
