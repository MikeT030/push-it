# Add a sandboxed Demo – We Push section

## What you will see

- A new **Demo – We Push** section directly below **Demo – Disciplines** in the admin area, protected by the same admin-only page access.
- Five fictional members using the existing animal avatars: two push-ups-only members, two Beginner kettlebell members training twice weekly, and one Expert member training three times weekly.
- **Load sample data** and **Reset demo data** controls. Sample activity stays in memory and disappears when leaving Admin.
- A non-wrapping **Push-ups | Combined | Kettlebell** selector above **Year | Week | Month**, with **Combined** selected initially and teal active styling.
- Horizontal swiping across the leaderboard/podium changes discipline with a three-panel snap animation. Swipes beginning on day/week chips continue scrolling those chips; mostly vertical gestures scroll the page.

## Tab behavior

### Combined
- Rank members by `push-ups + kettlebell minutes × shared conversion factor`.
- Use combined totals everywhere, including the stats strip, Daily, Weekly, and We Push Goal.
- Add `1,080 PU + 18 min`-style split lines and a small kettlebell icon beside participating members' names.
- Stack member/day bars using the existing purple push-up gradient plus teal kettlebell segments, label combined totals, and add a compact legend.
- Calculate the group goal from all members' push-up goals plus kettlebell goals converted with the shared factor.

### Push-ups
- Show push-ups only throughout, matching the current We Push presentation and rankings.

### Kettlebell
- Rank only members with kettlebell activity in the selected period, by minutes.
- Replace each goal badge with that member's percentage of their personal kettlebell target.
- Show inactive members in a muted **Not training kettlebell yet: …** line.
- Use **Total min**, **Avg. min/week**, and **Workouts this week** in the stats strip.
- Show minute-based Daily and Weekly cards with group targets summed from participating members' personal targets.
- Show We Push Goal in minutes with hours alongside, such as `9,000 min · 150 h`.

## Implementation

- Add `src/lib/demoWePush.ts` for fictional member profiles, sample activity generation, period filtering, ranking, targets, stacked-bar values, and aggregate calculations.
- Add `src/components/admin/disciplines/DemoWePush.tsx` for the sandbox and its demo-only card presentations.
- Reuse `LeaderboardPodium` through optional display fields/props for split totals, kettlebell icons, and target-percentage badges; existing callers retain their current rendering and behavior.
- Recreate Daily, Weekly, stats-strip, and Goal markup from the existing components inside the sandbox because the live versions query production data. Reuse their styling and reusable visual pieces where practical; do not call live-data hooks.
- Lift only the kettlebell conversion-factor state from `DemoDisciplines` to `AdminPage`, passing it into both demos so edits update both immediately. Other Disciplines settings and behavior remain unchanged.
- Add the new section to `AdminPage` immediately after Demo – Disciplines. No production page, database table, query, or mutation changes.
- Add focused tests for the 10-PU default conversion and shared-factor recalculation, mixed-profile rankings, period totals/targets, kettlebell-only filtering, and combined goal calculations.

## Verification

- Run the demo logic tests and TypeScript checks.
- Exercise the admin sandbox in the browser at 375px: all three tabs, period/view switches, day/week chips, swipe behavior, sample loading/reset, and live conversion-factor updates.
- Confirm no network requests to live activity/group tables originate from the new sandbox and that existing production We Push files and behavior remain unchanged.
