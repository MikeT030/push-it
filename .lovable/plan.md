# We Push: Push-ups | Combined | Kettlebell

The demo exists on the Admin page, so its look and rules are the template. The push-up data, goals and saving stay as they are, and 1 kettlebell minute stays 10 PU.

## One thing to approve: who can see kettlebell minutes

Today each person can only read their **own** kettlebell minutes, so a group ranking is impossible. I will let signed-in members read each other's minutes and workout dates, the same way push-ups already work. This only applies while kettlebell is available to them (admins always, everyone when it is live). Nobody can change another person's workouts.

Kettlebell is live since midnight, so all members will see the tabs once you publish. Nobody has logged a kettlebell workout yet, so the Kettlebell tab starts empty and Combined equals Push-ups until the first one.

## What you will see

```text
Leaderboard & Stats
[ Push-ups | COMBINED | Kettlebell ]   <- new, one line at 375px
[ Year ] [ Week ] [ Month ]
        podium / list                  <- swipe here changes tab
  stats strip
  Daily We Push
  Weekly We Push
  We Push Goal 2027
```

**Combined (default)**
- Ranking and totals in PU. Each member has a small split line, such as "1,080 PU + 18 min", and a kettlebell icon if they trained in that period.
- Streak and average count days with push-ups or kettlebell.
- Daily and Weekly bars use the demo's bars, with a small gap and icon between push-ups and kettlebell. Tap one for the split.

**Push-ups**
- Exactly today's page.

**Kettlebell**
- Ranking by minutes, with "54 min" as the main number and "3 workouts" below. The badge shows % of the personal target for the period.
- Streak and average push-ups are not shown here, because they describe push-ups.
- Muted line at the bottom: "Not training kettlebell yet: ...". It lists members who have a name; accounts without one are left out.
- Stats strip: Total min, Workouts, Avg. min/week. These cover the year, like today's strip.
- Daily, Weekly and the group goal are in minutes.

**Without kettlebell access** (off, or teaser for regular users): today's page, no tabs. The admin "Preview as regular user" switch follows the same rule.

## How targets are counted

- **Personal kettlebell target:** day = one workout (18/24/30 min), week = workout × 2 or 3, month = week target × days in the month ÷ 7, year = week target × 50.
- **Group kettlebell target:** the sum for members who logged kettlebell in the last 30 days. Every account has a preset plan, even people who skipped kettlebell, so counting everyone would inflate the goal. Push-ups already use the same 30-day rule.
- **Combined target:** today's push-up target plus the kettlebell target × 10.
- Tapping a member still opens the same player card with their push-up figures, on every tab.

## Technical details

- Migration: replace the own-rows SELECT policy on `kettlebell_entries` with one for authenticated users gated by `can_use_kettlebell()`. Insert, update and delete policies stay unchanged.
- New `src/lib/wePush.ts` (pure ranking, targets, totals) with tests, and `useGroupKettlebell` in `useGroupData.ts`: paginated, Berlin challenge year, same demo/real account separation as push-ups.
- `GroupPage`, `DailyGroupOverview`, `WeeklyGroupOverview`, `GroupMountainGoalCard` and `LeaderboardPodium` take the selected tab; the push-ups path keeps its current code.
- Saving a kettlebell workout refreshes the group figures after the save succeeds.
- If kettlebell data cannot load, Combined and Kettlebell show an error with a retry instead of wrong totals.
- The admin demo stays unchanged.

## Checks

- Tests for ranking, split, workouts, targets and the 10 PU conversion.
- Browser: all three tabs in Classic, Midnight and Frost at 375px and desktop; tap and swipe; chips still scroll; Year/Week/Month; empty state; no tabs without access; Push-ups tab identical to today.
- Access: a member can read group minutes but cannot change someone else's.
