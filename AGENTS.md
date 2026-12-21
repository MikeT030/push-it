# Project architecture rules

- Record every reached goal as an immutable row in `completed_goal_history`; milestone snapshots must remain unchanged when later push-ups or goals are added.
- Render Past Challenges through the shared `PastChallengesContent` component so the profile layer and standalone page cannot diverge.
- Scope goal maths, group totals and `user_progress` to the current calendar year via `src/lib/challengeYear.ts` and `useCalendarYear`; never hardcode a year (the app must roll over on Jan 1).
- Start a new year's goal only through `start_year_with_goal`, which archives finished years into immutable `year_end_results` first; unknown past goals stay NULL rather than guessed.
- Keep the admin "Demo – Disciplines" sandbox on in-memory state with helpers in `src/lib/demoDisciplines.ts`; it must never use live-data hooks or tables, so tests stay safe for production data.
- Draw admin demo bars only through `DemoTierBar` with segments from `src/lib/demoDisciplineConfig.ts` (discipline config + one tier palette); new disciplines are added to that config, not to bar code.
- Gate every kettlebell surface through `useKettlebellFlag` / `src/lib/kettlebellFlag.ts` (mirrored server-side by `can_use_kettlebell()` in RLS); never check the flag or admin role ad hoc, so client and server visibility cannot drift.
- Keep the kettlebell model in `src/lib/kettlebell.ts` and the cards in `src/components/kettlebell/DisciplinePanel.tsx`, shared by the live tab and the demos; `demoDisciplines.ts` only re-exports it plus sample data, so there is one source of truth.
- Keep the admin "Demo Welcome" flow in `src/components/admin/DemoWelcome.tsx` on local state with helpers in `src/lib/demoWelcome.ts`; it must not import `WelcomeShell`, the backend client, auth or the router, so it can never save a goal.
- Resolve the color theme only through `ColorThemeSync` / `resolveTheme` in `src/lib/colorTheme.ts` from the central `app_theme` row (global theme + admin preview); never add a per-device theme setter. Keep light-theme styling in the Frost-scoped block of `src/index.css` and read Frost-only tokens as `var(--token, <dark value>)`, so the dark themes cannot change by accident.
