# Kettlebell exercises layer

## Scope
Add a read-only exercise guide from the top-right menu. Leave workout logging, goals, theme selection, rollout rules, demos, and the existing book layer unchanged.

## Menu
- Place a Kettlebell icon directly before the book icon on You Push, We Push, and Profile, where the book menu currently appears.
- Match the existing icons’ size, stroke, color, button shape, and spacing.
- Use the shared Kettlebell feature hook: show for eligible admins, teaser users, and live users; hide while loading, unavailable, or explicitly off.
- The explicit off requirement applies to this new icon only; existing admin tab behavior stays unchanged.

## Exercise layer
- Reuse the same Sheet primitive as the book layer, with its full-height bottom opening, animation, themed background, safe-area spacing, scrolling, and close-button placement.
- Title: “Kettlebell exercises”.
- Intro: “One round = all 6 exercises, 40s work / 20s rest each. Warm up first, e.g. with Around the Body.”
- Render six full-width glass tiles in one column, with a teal number badge, bold exercise name, complete static image, and muted body-area text.

| # | Exercise | Body areas |
|---|---|---|
| 1 | Figure 8 | Core, coordination |
| 2 | Deadlifts | Hips, hamstrings, lower back |
| 3 | Russian Kettlebell Swings | Hips, glutes, cardio |
| 4 | Russian Twists | Core, rotation · grip break |
| 5 | Kettlebell Rows | Upper back, biceps · 20s left, 20s right |
| 6 | Goblet Squats | Legs, glutes |

## Images and themes
- Use your six uploaded illustrations unchanged, stored as Lovable Assets with clean names: `kb-1-figure-8.png`, `kb-2-deadlifts.png`, `kb-3-swings.png`, `kb-4-russian-twists.png`, `kb-5-rows.png`, `kb-6-goblet-squats.png`.
- Lazy-load images, preserve their proportions, and show them without cropping.
- Image plates: 16px corners, white 60% border; white background at 88% in Classic, 90% in Midnight, and 65% in Frost.
- Use existing glass-card and muted-text theme tokens for the tiles.

## Technical details
- Create one shared exercise panel and gated menu trigger, reused by all three pages.
- Use the existing shared feature hook without changing its access calculations.
- Keep the guide presentational: no workout writes, timers, tracking additions, or new tables.

## Verification
- Check icon order and visibility for admin-only, teaser, live, and off states.
- Check opening, scrolling, closing, and keyboard dismissal using the same Sheet behavior as the book layer.
- Check all six images and text in Classic, Midnight, and Frost at 375px and desktop width.
- Run relevant tests and review the build check before completing.
