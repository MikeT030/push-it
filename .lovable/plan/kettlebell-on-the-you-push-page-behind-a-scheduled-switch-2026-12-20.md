# Kettlebell on the You Push page, behind a scheduled switch

## What you get

### 1. The "kettlebell" switch (one shared setting for everyone)
Four states, stored once on the server so a change reaches all users without a new release:

| State | Who sees the Push-ups / Kettlebell tabs | Kettlebell tab |
|---|---|---|
| off | nobody (page looks exactly as today) | — |
| admin | admins only | fully usable for admins |
| teaser | everyone | preview only: button reads "Starting Jan 1", muted, no ring animation, no minus button, tap shows the toast "Kettlebell training starts January 1"; cards show the same message as their empty state; nothing can be saved |
| live | everyone | fully usable |

- State right after this change: **admin**.
- Admins always keep full kettlebell access, in every state (including off and teaser).
- The rule is also enforced on the server: outside "live", only admins can save or read kettlebell entries, so the teaser cannot be bypassed.
- Open apps pick up a change within about a minute (and at once when the app is reopened); the scheduled switch times flip on their own, without anyone pressing anything.

### 2. Admin → "Kettlebell feature" panel
Placed near the top of the Admin page, above the demo sections.
- Select: manual state (off / admin / teaser / live).
- "Teaser from" and "Live from" date-time fields, shown and entered in Europe/Berlin time, each with a clear button. Starting values: Dec 25, 2026 00:00 and Jan 1, 2027 00:00.
- Status line, for example: "Effective now: Admin only · Teaser starts Dec 25, 00:00 · Live starts Jan 1, 00:00".
- Effective state: "Live from" passed → live; otherwise "Teaser from" passed → teaser; otherwise the manual state. Manual "off" overrides both dates, and the status line then reads "Effective now: Off · manual off overrides the schedule".

### 3. You Push page when the tabs are visible
- Push-ups | Kettlebell tabs under the date line, same look as the demo.
- The Push-ups tab is today's page content, untouched. The app always opens on Push-ups; the last tab is not remembered.
- Switch by tapping a label or swiping on the Daily card. A swipe only counts when it moves more than 40px sideways and more sideways than up/down, so tapping PUSH IT never switches. Swipes starting in the week chips or the calendar strip keep scrolling those.
- Kettlebell tab = the demo's cards with real data: Daily (PUMP IT, minus, today / target, stats), Calendar strip, Weekly (week chips, bars, day list), Yearly (day / week / year toggle, completed / remaining / goal, hours).
- A small settings row on the Kettlebell tab replaces the demo's control card: Level (Beginner 18 / Athlete 24 / Expert 30), Training style (Circuit +6 / Sets +3·4·5), Workouts per week (2 / 3). These are saved per user and define the kettlebell goals (weekly = level × workouts, yearly = weekly × 50), as in the demo.
- In teaser, the button text takes its date from "Live from" (so "Starting Jan 1" with the default).

### 4. Kettlebell model
Same as the demo: minutes as the unit, the three levels, Circuit (default) or Sets, and 1 kettlebell minute = 10 PU kept as one single value.

### 5. Data
- Kettlebell minutes are saved in their own place, one value per user and day, fully separate from push-up entries. Push-up entries, goals, celebrations and yearly rollover are not touched.
- The combined lines from the demo ("Total today: 300 PU (120 push-ups + 18 kb min)", weekly and yearly combined) appear only on the Kettlebell tab and only for people with full access: admins in "admin", everyone in "live". Never in off or teaser.

## Not included in this step
- **We Push, the leaderboard and group totals stay push-ups only in every state**, including "live". That keeps "no kettlebell values anywhere" true for off and teaser, but it also means combined group numbers do not exist yet after Jan 1. Bringing the Demo – We Push combined view into the real We Push page would be a separate step — tell me if you want it in this one.
- No kettlebell goal screen in the real welcome flow (the Demo Welcome stays a demo).
- All admin demo sections stay as they are.

## Technical details
- Migration (additive only):
  - `feature_flags` (key, manual_state, teaser_from, live_from), seeded with the `kettlebell` row: `admin`, `2026-12-25 00:00 Europe/Berlin`, `2027-01-01 00:00 Europe/Berlin`. Read: signed-in users. Update: admins only (`has_role`).
  - `kettlebell_effective_state()` and `can_use_kettlebell()` (admin, or effective state `live`) as `SECURITY DEFINER` helpers mirroring the client logic.
  - `kettlebell_entries` (user_id → profiles, date, minutes ≥ 0, unique per user and day), RLS: own rows only and only when `can_use_kettlebell()`, for select / insert / update / delete.
  - `profiles`: `kb_level` (default beginner), `kb_style` (default circuit), `kb_workouts_per_week` (default 2).
- Shared pure logic moves to `src/lib/kettlebell.ts` (levels, steps, targets, factor) and `src/lib/kettlebellFlag.ts` (effective state, access, status line, swipe rule); `demoDisciplines.ts` re-exports from there so the demos keep working unchanged and stay in memory only.
- `useKettlebellFlag` (query, refetch on focus + every 60s, local timer for the schedule), `useKettlebellData` (entries + settings), `KettlebellTab` component, `DisciplineTabs` wrapper used by `TotalPage` only when tabs are visible; in "off" the page renders today's tree with no wrapper.
- Tests: effective-state table (incl. off override and cleared dates), access per state for admin / non-admin, swipe threshold, teaser button label.
- Check in the running app as admin and as a normal user for each of the four states, at 393px width, including that no kettlebell write is sent in teaser.
