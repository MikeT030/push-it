# Security and robustness fixes

No screen, calculation or feature changes, and no stored data is deleted or altered.

## Report: existing rows against the new limits

Checked on the live data, Jan 2, 2027 (Berlin):

| Check | Rows | Violations |
| --- | --- | --- |
| Push-up count outside 0–2000 | 1,480 | 0 (lowest 1, highest 1,000) |
| Push-up date later than tomorrow | 1,480 | 0 (latest Jan 1, 2027) |
| Kettlebell date later than tomorrow | 0 | 0 |

Nothing blocks the new limits. I will run the same check again just before applying them.

## One thing to know: the daily limit is already 1,000

The database already refuses more than **1,000** push-ups per day, and the app stops at 1,000 too. I will add the 0–2000 rule you asked for **and keep the stricter 1,000 rule**, so the real limit stays 1,000. If you meant to raise it to 2,000, tell me; that would be a feature change.

## 1. Real and demo accounts separated in the database

There are 12 real and 3 demo accounts. Today every signed-in account can read both groups directly from the database; only the app filters them.

- Real accounts can read only real accounts, and demo accounts only demo accounts, for profiles, push-ups, counter workouts and kettlebell entries.
- Everyone can still read their own rows. Both admins can still read everything.
- Kettlebell entries also stay hidden from anyone who has no kettlebell access yet.
- Adding, editing and deleting your own rows works as before. The filter in the app stays as it is.
- Group kettlebell totals, yearly progress and past-year standings already read with the viewer's own permissions, so they inherit the new rules. I will confirm this with real requests.

One effect: in the avatar picker, demo users will no longer see avatars taken by real users as "taken", and the other way round. This follows directly from the separation.

## 2. Data limits

- Push-up count: 0–2000, next to the existing 1,000 limit.
- Push-up and kettlebell dates: no later than tomorrow in Berlin time.

## 3. Demo deletion

Deletion is allowed only when the profile is marked as a demo account. The marker in the account's sign-in metadata no longer counts. No current account relies on that marker alone, so all 3 demo accounts stay deletable.

## 4. Tests

- Add a `test` script that runs all existing test files (20 files, 129 tests, all passing now).
- Add tests for the demo deletion rule: demo profile is deleted, real profile is refused, real profile with only a demo marker is refused, non-admin is refused.

## How I will check it

1. Create one temporary demo account. Signed in as it, confirm that it reads only demo rows in all four tables, both group views and the past-year standings.
2. With it, confirm that 2,001 push-ups and a date after tomorrow are refused, and that a normal entry for today is saved.
3. Confirm that an admin still sees both groups, and compare group totals before and after.
4. Check the real-member view with a read-only simulation, without signing in as anyone.
5. Delete the temporary account through the updated deletion. Your existing accounts are not touched.

## Technical details

- One migration:
  - `public.same_cohort_user_ids()`: `STABLE SECURITY DEFINER`, fixed `search_path`, returns ids whose `is_test` equals the caller's. Execute is granted to `authenticated` and `service_role` only. It is a set-returning form of the suggested `same_cohort(target_user_id)`, so it runs once per query instead of once per row, and it avoids recursive RLS on `profiles`.
  - Replaces the four SELECT policies with: own row OR admin (`has_role`) OR `user_id IN (SELECT same_cohort_user_ids())`. On `kettlebell_entries` this is combined with `can_use_kettlebell()`.
  - `CHECK (count BETWEEN 0 AND 2000)` on `push_up_entries`; `count_bounds` (0–1000) is kept.
  - One `BEFORE INSERT OR UPDATE OF date` trigger function for both entry tables. A trigger is used because a CHECK must not depend on the current time.
- `user_progress` and `group_kettlebell_daily` are `security_invoker` views, and `past_year_group_standings` is a `SECURITY INVOKER` function, so none needs a rewrite.
- `supabase/functions/delete-demo-account/index.ts`: remove the `user_metadata` check, then deploy.
- `package.json`: `"test": "bun test src"`. New file: `src/lib/deleteDemoAccount.test.js`.
- The database rules and the deletion go live immediately, without publishing.
