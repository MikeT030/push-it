# Past Challenges in the Insights style

## What you will see

The Past Challenges layer keeps its header (target icon, title, subtitle, close button), the year headings and the footer line. Each reached challenge changes from the table-style card to this:

```text
2026
┌───────────────────────────────────────┐
│ 🏆 Goal reached        [100% of goal] │
│ 30.002 PU                             │
│ Total · Goal 30.000 PU                │
│ ───────────────────────────────────── │
│ Sep 17, 2026                          │
│ Completed                             │
│ ───────────────────────────────────── │
│ 260 days                              │
│ Jan 1 – Sep 17, 2026                  │
└───────────────────────────────────────┘
Insights for this challenge
[ Personal bests ]  best day / week / month
[ Consistency    ]  Ø PU/day · Days logged · Best streak
[ Group wins     ]  Daily · Weekly · Monthly
[ Your push days ]  weekday bars with tier colors
```

### Goal card
- Same card as "Personal bests" in Insights: big number with a small unit, a muted line below, thin dividers between the three rows.
- Header: trophy + "Goal reached"; on the right a teal pill showing "100% of goal", or the real percentage when it is above 100.
- Rows: total with "Total · Goal … PU", the completion date with "Completed", and the number of days with the period ("Jan 1 – Sep 17, 2026").
- The old table rows are removed. These three rows keep reading the saved milestone, so they never change later.

### Insights for this challenge
- A small label "Insights for this challenge", then four cards with the same spacing as in the Insights layer.
- **Personal bests**: best day, best week and best month inside the period, each with its date line.
- **Consistency** (new, in the three-tile style of "Group wins"): "Ø PU/day", "Days logged", "Best streak".
- **Group wins**: daily, weekly and monthly wins inside the period; tapping a tile still lists the dates.
- **Your push days**: the existing weekday bar chart with its tier colors and animation, with the text "Average push-ups by weekday during this challenge."
- Every value counts only push-ups logged from the challenge's start date to its completion date. A week or month that is only partly inside the period counts just its days inside it.

### Several challenges
- Newest challenge first, as today.
- Only the newest challenge shows its insights open. Each older one shows the goal card and a "Show insights" row with a chevron; tapping it opens the insights for that challenge ("Hide insights" closes them).

### Themes
- All cards use the theme tokens, checked in Classic, Midnight and Frost.
- The layer gets the same backdrop as the Insights layer, so the cards sit on the same surface.

## What stays the same
- How challenges are detected and stored, and every saved record.
- The hidden 1,722 PU card stays hidden.
- "Year-end result" cards for unfinished years stay as they are.
- The Insights layer itself looks and counts exactly as today (full history of the current year).
- Both entry points (the layer in the profile and the standalone page) keep sharing one screen.

## One thing to know
All saved challenges currently start on Jan 1, so a later challenge in the same year (for example 47,800 after 30,000) covers the earlier one's period too. Its insights therefore include those earlier months. I will not change those periods.

## Technical details
- `src/lib/insights.ts`: pure `computeInsights(entries, userId, range?)` moved out of `InsightsCard.tsx`, with an optional `{ start, end }` range; adds average per day, days logged and best streak. Plus `challengeDays(start, end)` and `goalPercent(total, goal)`.
- `src/components/insights/InsightCards.tsx`: `PersonalBestsCard`, `GroupWinsCard`, `PushDaysCard`, `ConsistencyCard`, shared `InsightSection`/`BestRow`/tile, moved from `InsightsCard.tsx` unchanged in look. `InsightsCard.tsx` renders them without a range; `PastChallengesContent.tsx` renders them with the challenge period. No duplicated card code.
- `useGroupEntries(year?)`: optional year (default the current calendar year, same cache key), so a challenge from an earlier year can load that year's group entries after New Year. Loaded only when a challenge's insights are open.
- Hard-coded border/popover colours inside the moved cards switch to the existing tokens (`--surface-border`, `--divider`, popover).
- Tests in `src/lib/insights.test.js`: values outside the period are ignored, partial weeks are clipped, streak/average/days logged, 260 days for Jan 1 – Sep 17, percentage pill, and "only the newest challenge is open".
- Browser check of the layer at 393px in all three themes with writes blocked, plus a regression look at the Insights layer.
- Add an `AGENTS.md` rule: insight cards live in `src/components/insights/` and take a date range; never copy them per screen.
