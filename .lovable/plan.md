# Demo Welcome with kettlebell goal (admin only)

## One thing to know first

There is no "Demo Welcome" section in the admin area today. The admin page only has a **Welcome** button, and it opens the real welcome screen, which saves a real goal. So this plan adds a new **Demo Welcome** section to the admin page as a sandbox copy of that screen. The existing Welcome button and the real welcome flow stay exactly as they are.

## What you will see

A new collapsible **Demo Welcome** section on the admin page, next to the other demo sections. It keeps its state while collapsed and forgets everything when you leave the admin page.

### Screen 1: Push-up goal

- Same look as the real screen: icon, "Welcome to the Team", subtitle, "Xd remaining in 2026", the 50 / 60 / 70 / 82 PU / day cards, the "Your #" card, "≈ X by Dec 31", **Confirm goal**, "You can change this anytime".
- **Confirm goal** keeps the push-up goal and goes straight to the summary (push-ups only).
- New second button below it, same width, outline style with lower emphasis:
  - An option is selected or a custom number is typed: **Confirm & add kettlebell**. Keeps the push-up goal and opens the kettlebell screen.
  - Nothing selected: **Kettlebell only**. Opens the kettlebell screen without a push-up goal.

### Screen 2: Kettlebell goal

- Same layout and card style. Kettlebell icon inside the same colored rings.
- Title "Add Kettlebell Training", subtitle "Set your weekly kettlebell goal. One workout = 18 min (6 exercises × 3 rounds, 40s work / 20s rest).", then "Xd remaining in 2026".
- Cards:
  - 18 min / week, hint "1 workout"
  - 36 min / week, hint "2 workouts"
  - 54 min / week, hint "3 workouts"
  - 72 min / week, hint "3 × Athlete"
  - "Your #" min / week, minimum 18
- Right side of each card: "≈ X min by Dec 31" (minutes per week × remaining days ÷ 7, rounded), and below in small text "≈ Y h / year" (minutes per week × 52 ÷ 60, rounded to whole hours).
- **Confirm goal** keeps the weekly kettlebell goal, training style "Circuit". Disabled until a card is chosen, or while the custom number is below 18.
- **Skip for now** text link, shown only when a push-up goal was confirmed on screen 1. Hidden after "Kettlebell only", so at least one goal is always set.
- "You can change this anytime" footer.
- A back arrow returns to the push-up screen with its selection and typed number kept.

### Screen 3: Summary

- One line with the goals that are set, for example "Push-ups: 82 / day · Kettlebell: 36 min / week", or only one of them.
- **Restart demo** button clears everything and returns to screen 1.

## Not included

- No change to the real welcome, recalibrate or goal-reached screens.
- No change to the Demo – Disciplines or Demo – We Push sections; the goals picked here are not passed on to them.

## Technical details

- New `src/components/admin/DemoWelcome.tsx`: its own markup copied from the visual classes of `WelcomeShell`, with local `useState` only. It does not import `WelcomeShell`, the backend client, auth, the query client or the router, so nothing can be saved or navigated.
- New pure helpers in `src/lib/demoWelcome.ts`: kettlebell options, `kbMinutesByYearEnd(minPerWeek, daysRemaining)`, `kbHoursPerYear(minPerWeek)`, `secondaryLabel(hasPushupChoice)`, `summaryLine(goals)`, minimum-18 validation.
- `src/lib/demoWelcome.test.js` covering the two formulas (18 → 16 h, 36 → 31 h, 54 → 47 h, 72 → 62 h), the minimum of 18, the button label per state, and the summary line with one or both goals.
- `AdminPage.tsx`: one new `DemoAccordion` with `keepMounted`, rendered inside a centered column capped at the same width as the real screen.
- Kettlebell icon reuses the existing `kettle_bell_2` asset.
- Check in the running app as an admin at 375px: both button labels, back keeps the selection, Skip visibility in both paths, summary, restart, and that no backend request is made while using the demo.
