# Kettlebell workout labels, dots and group targets

## Scope
Update only the specified kettlebell cards on You Push and We Push. Keep push-up screens, tab behaviour, rankings, saved entries, personal goal calculations and the conversion of 1 minute = 10 PU unchanged.

## 1. Workout labels
- Count a workout once per positive logged day for a person. Group counts add each member’s distinct positive logged days, not just the number of calendar days.
- You Push Weekly: keep the big minute total; replace `min logged` with `min · 3 workouts`, using primary text and medium weight for the workout number and muted surrounding text.
- Daily and Weekly We Push on the Kettlebell tab: use `Minutes · 3 workouts`, calculated for the selected day or week.
- Use `1 workout` and `0/2/3 workouts` appropriately.

## 2. Yearly summaries
- On You Push’s kettlebell Yearly card, remove hour equivalents from Completed, Remaining and Goal. Add the workout count under Completed as a separate small line, keeping each minute value on one line.
- The existing Day / Week / Year choice determines the Completed workout count as well as its minute value.
- Add the yearly group workout count under Completed in We Push Goal, on the Kettlebell tab only. Its minute values already omit hours; retain that layout.
- Preserve hours in the existing personal plan summary below the progress bar.

## 3. Weekly workout markers
- Add a reserved-height row between each bar and weekday letter, without changing bar colours or weekday alignment.
- Personal Weekly: show a 5px teal dot (#0ABAB5) when that day has positive minutes.
- Group Weekly on the Kettlebell tab: show a dot for one training member, or the distinct member count in teal at about 10px for multiple members.
- Empty days keep the placeholder height. Markers fade in with bar growth; respect reduced motion.

## 4. Correct Kettlebell-tab group targets
The current group target includes only members who logged kettlebell in the last 30 days. The live data currently has no positive 2027 kettlebell entries, so the group target is zero despite saved personal plans.

- On the Kettlebell tab, sum the valid saved personal plans of all members in the viewer’s existing group, regardless of workout activity.
- Weekly target = sum of personal weekly minute targets. Daily target = that summed weekly target divided by 7, rounded to a whole minute. Yearly target = sum of personal yearly minute targets.
- Use the same daily baseline for the group daily bars and their member contributions.
- If the summed plan target is zero, show `No kettlebell goals yet` instead of a zero percentage and zero-target message; retain any logged totals.
- Profiles currently have default kettlebell plans and no separate “has chosen a goal” marker. Treat a valid saved plan as a goal, without adding fields or guessing who opted in.
- Leave Push-ups and Combined target rules, personal daily workout targets and leaderboard badge calculations unchanged.

## 5. Verification
- Add regression tests for distinct member/day counting, selected ranges, positive minutes only, plan targets before any workout, daily rounding, and missing goals.
- Check personal Weekly/Yearly and group Daily/Weekly/Goal with sample responses, including one and multiple workouts, empty days, no goals, and changing the selected period.
- Check Classic, Midnight and Frost at 375px and desktop, including single-line minute values and aligned weekday letters.
- Confirm push-up and Combined cards remain unchanged and no stored workouts or goals are modified.

## Technical details
Reuse the existing kettlebell entries and group projection in `src/lib/wePush.ts`, updating only the Kettlebell-mode group target branch. Use shared read-only workout-count helpers and a small marker presentation where needed. Pass the group workout total to the existing goal card. No database changes are needed.
