# Calm nine-second kettlebell teaser preview

## Scope
Update only the animated and reduced-motion previews in step one of “Demo – What's new”. Keep step two, overlay copy and navigation, production training screens, stored data, and theme settings unchanged.

## Nine-second sequence
| Time | Preview |
| --- | --- |
| 0.0–1.0s | Rest on the Push-ups Daily card. |
| 1.0–2.0s | A subtle touch circle swipes left; slide to Kettlebell over about 600ms, then settle. |
| 2.0–2.8s | Hold the Kettlebell Daily card at zero. |
| 2.8–3.6s | One PUMP IT tap; count from zero to six minutes and update the ring. |
| 3.6–4.2s | Hold at six minutes. |
| 4.2–5.2s | Scroll smoothly inside the preview window to Weekly. |
| 5.2–7.2s | Grow the weekly bars, including tier bands and the final sweep, within this two-second window. |
| 7.2–8.0s | Hold the completed Weekly card. |
| 8.0–9.0s | Scroll back to Daily and slide back to Push-ups, ready to repeat. |

Use calm ease-in-out motion for the swipe and scrolling. Keep the touch indicator semi-transparent and show only one tap.

## Preview window and Weekly example
- Keep the same allotted preview space; clip the scrolling content inside a fixed-height scaled window rather than shrinking the full Daily-plus-Weekly stack to fit.
- Show the Daily and Weekly cards as content inside that window, with tabs above the Daily card.
- Reuse the real Daily card and shared tier-bar rendering. Compose the Weekly example within the admin preview only, matching the existing kettlebell Weekly card styling.
- Use a fixed illustrative week: Mon 18, Tue 0, Wed 18, Thu 0, Fri 24, Sat 6 (example “today”), Sun 0 minutes. The daily target is 18 minutes, so Friday includes a purple band above 100%; Saturday is teal.
- Keep the example independent of the real calendar and account logs. Reset bar growth each loop, starting when Weekly comes into view.

## Reduced motion
Replace the loop with two static frames side by side: Kettlebell Daily at six minutes and Kettlebell Weekly with finished bars. Disable preview scrolling, touch animation, and bar growth in this mode.

## Technical details
- Extend the existing loop helper with the nine-second timing, scroll position, and weekly-animation phase, without changing step-two helpers.
- Keep the Daily/Weekly composition and measured scroll distance in the step-one preview.
- Speed up bar growth and sweep only under the step-one preview's scoped styles; do not modify the shared bar defaults.
- Update the loop regression tests with the requested timing boundaries, count-up, Weekly phase, return, and reset.

## Verification
- Run the helper tests and latest app checks.
- Walk through the running admin demo at 375px and desktop: capture Daily, count-up, Weekly with purple tier, and return; confirm the frame stays clipped and navigation remains visible.
- Verify the two reduced-motion frames with finished bars.
- Check step two still offers its three theme choices and behaves as before.
- Use simulated account data with live writes blocked for browser checks.
