# We Push round discipline switcher

## Scope
Restyle only the existing Push-ups | Combined | Kettlebell control on We Push. Preserve its order, Combined default, URL selection, keyboard navigation, podium swipes, feature-flag visibility, and all cards and calculations. Leave Year | Week | Month unchanged.

## Appearance
- Center three icon-and-label buttons beneath Leaderboard & Stats, with approximately 14px between buttons.
- Use 44px circles, centered 20px icons, and 11px labels below. Keep approximately 14px from title to circles and from labels to the period row. Change title spacing only when the discipline switcher is visible.
- Reuse the exact flexed-arm artwork from You Push navigation and the existing menu kettlebell artwork; use Lucide Layers for Combined.
- Inactive circles remain transparent with a 1px theme-border outline; icons and labels use muted theme text.
- Active circles use #0ABAB5 with #062E2C icons. Active labels use #5ED3CF in Classic/Midnight and #078F8B in Frost, with medium weight.

## Motion and accessibility
- Fade background, border, and icon/label colors over 200ms ease-out on both tap and swipe selection; pressed circles scale to 0.96.
- Disable transitions and pressed scaling under reduced motion.
- Provide named buttons with aria-pressed, including the label in the clickable area. Retain existing arrow-key, Home, and End selection and focus behavior.

## Technical details
Replace the sliding-pill markup in GroupPage without changing selection or swipe handlers. Share the existing navigation arm icon without changing its appearance. Use narrowly scoped switcher styles, including a Frost-specific active-label token and a current-color mask for the existing kettlebell artwork.

## Verification
Check Classic, Midnight, and Frost at 375px and 1280px: circle/icon dimensions, gaps, active/inactive colors, no wrapping, tap selection, keyboard focus, swipe selection, reduced motion, and hidden-feature appearance. Verify the period control remains unchanged and check the latest build result.
