# Move the hierarchy redesign into production safely

## Goal
Use the current Admin hierarchy redesign as the presentation for You Push and We Push, with production data and working workout controls. Keep Classic available for immediate rollback and retain both the Admin demo and the frozen production references.

The approved exception is **one isolated, server-stored layout setting with admin-only write access**. No changes to workouts, calculations, themes, kettlebell rollout or their access rules are permitted.

## 1. Record the production baseline
- Record the current Classic values for the signed-in admin and group before wiring the new presentation.
- Trace each displayed figure to the existing production reader or helper. The preview currently calculates several values itself, including personal forecasts, weekly targets and group rankings; those calculations must not become a competing production source.
- Preserve existing differences between production cards rather than silently standardising their formulas. Compare each new figure with the corresponding Classic figure.
- Preserve the current Classic page components unchanged. Introduce a separate layout selector around them rather than rewriting them.

## 2. Add the isolated layout setting and Admin control
Add **Page layout** in Admin:
- **Classic layout / New layout**: the global choice.
- **Preview new layout for admins only**: on by default; overrides the global Classic choice for admins only.

Initial state: regular users see Classic; admins see New.

Store both choices together in one singleton setting in Lovable Cloud. Signed-in users may read it; only admins may update it. Do not permit client creation or deletion. Saving refreshes the active layout without signing out; open sessions refresh automatically without a reload. While access or settings are unresolved, do not briefly expose New to regular users. A failed setting read falls back to Classic; a failed save leaves the last confirmed choice in effect and shows an error.

Switching to Classic and turning off the admin preview restores Classic for everyone. This changes only presentation, never entries or goals.

## 3. Connect the redesigned You Push page
- Carry over the preview’s typography, card order, glass styling, left-aligned discipline pills, fixed-position expanding menu and theme-matched expanded background.
- Keep the production Push it ring centred independently of the minus button. Connect the controls to the existing production handlers, including pending saves, validation, limits, animations and failure recovery; do not implement a new writer.
- Connect Kettlebell controls to the existing round/minute flow and access rules. Preserve teaser and unavailable states; a visible teaser must not allow logging.
- Use production values for Today, Yesterday, best day, streak, averages, target status, projected goal date, weekly total/target and yearly total/goal.
- Keep the horizontally sliding Today KPI strip with a top border only.
- Place the existing group activity indicator immediately below Today, followed by the standalone Calendar. Selecting a day updates the displayed count and connects logging to the same selected-date behavior as Classic.
- Keep weekly expansion inline and preserve existing week navigation and year bounds.
- Extract only display-specific helpers that have no production equivalent, such as avatar overflow text; test them. Do not alter existing data hooks or formulas.

## 4. Connect the redesigned We Push page
- Use the redesigned leaderboard, full podium and remaining members, centred small Week/Month/Year tabs, attached production KPIs and no Top 3 heading.
- Preserve the production push-up ranking/statistics path and existing Kettlebell helpers, rather than using the preview’s alternative push-up projections.
- Keep Today and This week expanding inline, along with production totals, targets, member filtering, contribution bars and year goal values.
- Keep Combined hidden in the New layout, as previously requested. Preserve its existing Classic presentation and calculations for rollback; compare its baseline as part of regression checks without adding a Combined tab to New.
- Preserve player details, permitted menu actions, scrolling, swipe constraints and theme behavior.

## 5. Verify before completion
### Numerical parity
Produce a compact Classic-versus-New comparison using the same account, group and dates:
- Personal Today, Yesterday, streak, average, best day and goal date.
- Personal week total/target and year total/goal.
- Group Today/week/year goal totals and targets, KPI values and podium order for Week/Month/Year.
- Push-ups and Kettlebell in both layouts; Combined remains verified in Classic and through its unchanged existing helpers.

A mismatch must be resolved by reusing the corresponding production calculation, not by changing the expected value.

### Workout checks
- Through the New layout, add exactly 1 push-up and confirm it is persisted; remove that exact addition and confirm restoration.
- Add 1 Kettlebell round, confirm the existing minute conversion and persistence, then remove the exact addition and confirm restoration.
- Use an isolated test account rather than changing the owner’s existing workout history. Check the real admin’s display values read-only.
- Check selected-date logging, disabled states, save failures and group refresh after a successful save.

### Access, appearance and rollback
- Test regular users and admins against both global choices and the admin-preview override, including refresh and a second open session.
- Check Classic, Midnight and Frost, 375px mobile and desktop, fixed menu placement, centred workout controls and horizontal KPI scrolling.
- Exercise off/admin/teaser/live Kettlebell decisions in tests and presentation checks without changing the live rollout schedule or another user’s permissions.
- Confirm switching back restores the untouched Classic pages and that Admin demos remain read-only and frozen references remain unchanged.
- Run all existing tests with `bun run test`, add focused tests for layout selection and any new display helpers, and resolve current code-check errors.
- Report measured parity values, restored test entries and any checks that cannot be exercised; do not claim unperformed checks passed.

## Technical details
- Introduce separate production presentation modules and a route-level layout resolver; retain `TotalPage` and `GroupPage` as the Classic implementations.
- Reuse production hooks and existing helper modules for reads and mutations. Where production calculation code is embedded in a card, add a presentation variant or pass its existing output into the new card instead of introducing another formula.
- Keep Admin `HierarchyPreview` read-only. Reuse presentational pieces where safe, without turning its disabled controls into live writers.
- Add a singleton layout-settings table with default Classic and admin preview enabled. Apply only its schema, seed row and access policies through the migration tool. No unrelated schema changes or realtime publication changes.
- Use the existing query client for setting reads and save invalidation; refresh open clients with a bounded setting-only refetch strategy on focus and at a short interval. Never poll workout writes.
- Add a pure layout-resolution helper with tests for defaults, permissions, overrides and failure fallback.
- Retain all existing routes, theme resolution, cohort filtering, year boundaries, conversion rules and save-success invalidation behavior.

## Completion criteria
The New layout matches the approved Admin presentation, its numbers match the corresponding Classic views, its workout controls use the existing save flow, and Classic remains immediately selectable. The only stored-data change is the approved layout setting.
