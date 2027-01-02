# Admin hierarchy redesign previews

## Scope

Create **Demo – Hierarchy redesign** in Admin with **You Push** and **We Push** preview tabs. Neither this section nor the referenced You Push hierarchy preview exists in the current Admin page, so both will be added together.

The previews use read-only real data for the signed-in admin and their existing cohort. They do not replace the live pages, change calculations, save workouts, change goals or themes, or modify the existing fictional Demo – We Push sandbox.

The two attached images guide layout and visual hierarchy only. Existing app components, icons, theme colors, backgrounds, noise, glass, animations and interaction behavior take priority. Archivo condensed headings will be added only within these previews; ordinary app typography remains unchanged.

## 1. Shared preview frame

- Mount the new section behind the existing Admin permission guard; load its preview content only when opened.
- Provide You Push and We Push tabs, showing one preview at a time at phone width and keeping them next to each other in the tab control.
- Share the group identity line and existing collapsible header action pill between previews. Use the real group identity when available; do not invent a group name or membership.
- Keep profile/menu icons visible and additional actions collapsed initially. Opening the menu must fit at 375px without losing icons or covering headings.
- Preserve the app’s theme-dependent page background, moving gradients, noise and glass effects inside the preview frame.
- Provide loading, empty and failure states. Never substitute fabricated numbers for unavailable data.

## 2. You Push preview

Follow the personal reference from top to bottom:

1. Group/header row, muted date, and large condensed **DAY [n] / [year length]** heading using the challenge calendar.
2. Existing Push-ups and Kettlebell icons, with the selected discipline emphasized. Keep the existing kettlebell visibility gate.
3. TODAY card: completed count and existing daily target, yesterday/last-workout information as applicable, existing progress ring and stat chips. The pictured workout controls remain visibly read-only: taps cannot log or change data, including through keyboard input or press-and-hold.
4. Group participation strip with actual avatars, participation count and progress.
5. THIS WEEK card using the existing chart and its animations, colors and tooltips.
6. Compact CALENDAR strip opening a read-only calendar view.
7. Current-year total/goal card with the existing progress and pace information.

Use existing personal data readers and calculations. Kettlebell remains workout-first wherever the live app is workout-first; do not convert its plan into a new daily goal to match the picture.

## 3. We Push preview

1. Shared group/header row, muted condensed **[members] MEMBERS · [n] PUSHED TODAY**, and **LEADERBOARD** heading.
2. Existing round Push-ups, Combined and Kettlebell icons. The selected icon expands into a labeled pill; Combined defaults when the existing gate permits it, otherwise use Push-ups only.
3. **TOP 3** on the left and a compact **Week | Month | Year** control on the right, defaulting to Week.
4. Compact existing podium: real avatar, name, total and one small split/workout line. Combined shows push-ups and minutes; Kettlebell shows workouts. Hide streak, average and goal badge only in this preview variant; preserve the existing rank colors and animation.
5. **Full ranking · streaks & averages** opens the existing detailed list within a preview layer. Preserve existing discipline-specific details and player-card behavior, without navigating away to a redesigned live screen.
6. TODAY card: total/target, group progress bar, four members sorted by value, existing animated member bars and combined split bars, plus **All [n] ›** to reveal the remaining members. Preserve the existing rule that the Daily group card is hidden for Kettlebell.
7. THIS WEEK card: total/target and existing group chart with animations, tooltips and workout markers.
8. **GROUP GOAL [current year]** card: large teal completed number, muted goal, thin progress bar and one existing pace line. The year follows the challenge year rather than being permanently fixed to 2027.

All displayed values, targets, conversion and ranking rules come from the existing live We Push path. No new group target or forecast formula is introduced.

## 4. Reuse and isolation

- Extend shared components only with optional presentation/read-only variants whose defaults preserve current behavior.
- Reuse the existing podium, detailed ranking, progress ring, charts, bars, calendar, header actions and discipline icons. Extract the detailed ranking from its page-local definition if necessary rather than duplicating it.
- Keep preview composition and preview-only styling under the admin hierarchy module. Reuse existing data hooks and calculation helpers; do not import the fictional sandbox’s data.
- Avoid mounting write-enabled personal cards unchanged. Read-only protection must exist at the callback level, not just by hiding a button.
- No database migration, policy change or new stored preference is needed.

## Technical details

- New admin preview module under `src/components/admin/hierarchy/`, mounted from `AdminPage` through the existing accordion and permission guard.
- Existing readers: `usePushUpData`, group hooks in `useGroupData`, and the gated personal kettlebell reader.
- Existing group projection helpers: `groupTraining`, `rankTraining`, shared tier bars and workout helpers. Use `challengeYear` / `useCalendarYear` for date bounds and labels.
- Add narrowly scoped presentation options to shared components where needed. Their live defaults must remain unchanged.
- Add an Archivo condensed font and preview-scoped heading class using the existing Tailwind/CSS setup and semantic tokens. Keep nonnumeric labels normal weight elsewhere; the condensed heading treatment is limited to this requested preview.

## Verification

- Check both previews at 375px, 393px and desktop size in Classic, Midnight and Frost, without saving a theme preference.
- Confirm no horizontal overflow, overlapping menu actions, clipped labels or cut-off totals. Check long member names and empty data explicitly.
- Exercise preview switching, menu opening/closing, disciplines, leaderboard periods, full ranking, all-member list, chart tooltips and calendar opening.
- Confirm non-admin access remains blocked and that preview interactions send no workout, goal or theme writes.
- Compare preview totals and targets with the corresponding live readers for the same discipline, date and period.
- Add small tests for any new read-only callback guard or preview data-selection rule, then run the existing `bun run test` suite and check the fresh build result.
- Recheck the live You Push and We Push screens plus the existing Demo – We Push sandbox to ensure their layouts and behavior remain unchanged.
