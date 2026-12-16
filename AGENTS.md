# Project architecture rules

- Record every reached goal as an immutable row in `completed_goal_history`; milestone snapshots must remain unchanged when later push-ups or goals are added.
- Render Past Challenges through the shared `PastChallengesContent` component so the profile layer and standalone page cannot diverge.
- Scope goal maths, group totals and `user_progress` to the current calendar year via `src/lib/challengeYear.ts` and `useCalendarYear`; never hardcode a year (the app must roll over on Jan 1).
- Start a new year's goal only through `start_year_with_goal`, which archives finished years into immutable `year_end_results` first; unknown past goals stay NULL rather than guessed.
- Keep the admin "Demo – Disciplines" sandbox on in-memory state with helpers in `src/lib/demoDisciplines.ts`; it must never use live-data hooks or tables, so tests stay safe for production data.
- Draw admin demo bars only through `DemoTierBar` with segments from `src/lib/demoDisciplineConfig.ts` (discipline config + one tier palette); new disciplines are added to that config, not to bar code.
- Keep the admin "Demo Welcome" flow in `src/components/admin/DemoWelcome.tsx` on local state with helpers in `src/lib/demoWelcome.ts`; it must not import `WelcomeShell`, the backend client, auth or the router, so it can never save a goal.
