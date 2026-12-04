# New-year reset and complete yearly history

## January 1
- Start the new year's goal progress at **0**, without deleting any previous push-ups.
- Ask returning users to choose a fresh yearly goal before entering the main pages. Keep first-time onboarding separate from the returning-user goal step.
- Count only the current year's push-ups toward its goal, daily pace, forecasts, and goal celebrations, including both daily-rate and PU / EOY inputs.
- Allow celebrations again in the new year, even if the new goal is smaller than a goal achieved last year.
- Update the current-year group totals, calendars, and daily/weekly overviews to use the new year. Preserve explicitly all-time statistics as all-time.
- Recheck the year when an open app resumes or crosses midnight, rather than relying on a reload.

## Past Challenges: every participating year
- Keep all existing reached-goal cards unchanged.
- Add a separate **Year-end result** under each finished year's left-aligned heading, with the final yearly total, final known yearly goal, percentage, and **Goal reached** or **Goal not reached** status.
- Include the year's average, best day, active days, and best streak using the existing card presentation.
- A year with a selected goal but zero push-ups still gets a result; years before someone joined do not.
- Finalize the ended year automatically on the user's first authenticated visit after year-end, **before replacing their old goal**. This also works for users returning days or months later.
- Recover past yearly totals from saved entries. Where the original yearly goal cannot be recovered reliably, show the total with **Goal unavailable**, rather than inventing a goal or completion.
- Save each year-end result once so later activity or goal changes cannot alter it. No current-year result is shown as finalized before December 31 ends.

## Technical approach
- Introduce shared calendar-year boundaries and year-aware query keys; remove hardcoded year starts and apply lower and upper date bounds to goal calculations.
- Audit personal totals, group totals, profile/player cards, forecasts, and the progress view together to avoid mixing lifetime totals with yearly goals. Keep streak behavior consistent with the existing grace-period rule.
- Add protected year-end snapshot storage separate from immutable reached-goal history. Users can read only their own snapshots; validated server-side functions create them.
- Make annual goal initialization atomic: archive any recoverable ended year, save the new goal/year, and reset the previous year's celebration marker together. Repeated requests must not create duplicate records or overwrite an initialized year's goal.
- Maintain enough goal-year history going forward to preserve final goals even after multiple year changes. Treat older, unrecoverable targets as unknown.
- Extend the shared Past Challenges renderer for both the profile layer and standalone page.

## Verification
- Test Dec 31 → Jan 1, including leap years and an app left open overnight.
- Test that **20,000 last year + 0 this year** cannot trigger a new **18,250** goal celebration.
- Test that **30,000 already logged this year + 60,000 PU / EOY** requires only **30,000 more**, while last year's entries are excluded.
- Test that reaching a new year's smaller goal still triggers its celebration.
- Test finished, unfinished, and zero-entry years; multiple reached goals in one year; missing historical targets; and repeat finalization.
- Verify the authenticated new-year goal flow and both Past Challenges views with dated test data, without changing real users' progress.

## Not included
App Store packaging, groups/invitations, notifications, and changes to the 1,000-PU daily cap.
