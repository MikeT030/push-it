# Fresh yearly leaderboards with preserved archives

## Confirmed findings

- It is January 1, 2027 in Berlin, but Lovable Cloud’s server date is still December 31, 2026 UTC.
- The group progress calculation uses that UTC year. It currently reports **221,139 push-ups**, all from **1,478 entries in 2026**. There are no 2027 push-up entries yet.
- The Year leaderboard and group statistics read this calculation. Week and Month read separately year-filtered entries, which explains the inconsistent screens.
- Original push-up entries are still saved. Year-end archive rows currently exist for two accounts; seven accounts with 2026 activity have no 2026 year-end archive row yet.
- Existing goal setup archives an account’s earlier years before replacing its goal. Existing year-end rows and reached-goal snapshots are immutable.

## Intended result

Leaderboard & Stats and We Push show only the current challenge year, starting at zero until someone logs new push-ups. Every original workout remains saved, and each participant can see their completed 2026 results in Past Challenges—including unfinished challenges.

No account’s real goal will be changed just to reset the display.

## Implementation

### 1. Correct current-year group progress

- Use the same Europe/Berlin calendar year as goal setup and the app’s shared year clock.
- Bound group totals and days logged to January 1–December 31 of that year, excluding older and future-year entries.
- Recompute progress from those current-year totals.
- Do not present a previous year’s goal as the current target for someone who has not completed new-year setup. Preserve their stored goal for archiving and leave setup responsible for replacing it.
- Keep access permissions and separation of real and demo accounts unchanged.

### 2. Align the visible group screens

- Check Year, Week and Month rankings, summary statistics, daily and weekly group overviews, player cards opened from rankings, and We Push Goal against the corrected year.
- Use the shared challenge year for year labels and yearly boundaries instead of independent device-year calculations.
- Preserve the current group-target formula and participation rule; count activity only from the fresh year, without importing December’s totals.
- Refresh affected totals after goal setup and new entries. Do not introduce separate copies of the yearly calculation.

### 3. Complete missing prior-year archives

- Create missing year-end results for completed years with activity, plus known prior-year goals, using the existing archive mechanism.
- Use a known goal only when its recorded goal year matches the archived year; otherwise leave the old goal unknown rather than inventing one.
- Leave existing archive rows and reached-goal snapshots unchanged. Preserve all original entries and the existing display-only exclusion of the accidental challenge.
- Confirm these results appear in each account’s existing Past Challenges view. Do not widen access to other users’ private archives.
- Keep the existing archive-before-new-goal flow for subsequent years; no scheduled job is added in this change.

## Verification

- Regression tests at the Berlin New Year boundary while UTC is still in the previous year.
- Entries before January 1 and after December 31 do not affect the current-year totals or rankings.
- With the current live data, group totals and Year rankings are zero/empty because there are no 2027 entries.
- A temporary account’s first 2027 entry updates its ranking and group totals without changing 2026 history.
- Archive coverage matches prior-year participants; original entry counts and totals and existing immutable snapshots are unchanged.
- Browser checks of rankings, statistics, We Push Goal and Past Challenges on a phone-sized screen, including a page left open through rollover.

## Technical details

- Update `public.user_progress` through an additive, security-invoker-preserving view migration using Berlin year bounds.
- Keep group readers in `src/hooks/useGroupData.ts` and date/year helpers in `src/lib/challengeYear.ts` / `useCalendarYear` authoritative.
- Align `GroupPage`, `DailyGroupOverview`, `WeeklyGroupOverview` and `GroupMountainGoalCard` where they calculate year boundaries independently.
- Use a separate data-only operation for missing archive rows; do not modify already-applied migrations or overwrite `completed_goal_history` / `year_end_results`.
- Verify the deployed view definition and actual results after the change, not only the migration output.
