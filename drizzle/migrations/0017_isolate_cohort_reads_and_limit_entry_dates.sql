-- Ids of every account in the caller's cohort (real or demo).
-- SECURITY DEFINER avoids recursive RLS on profiles; set-returning so policies run it once per query.
CREATE FUNCTION public.same_cohort_user_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id FROM public.profiles p
  WHERE p.is_test = (SELECT v.is_test FROM public.profiles v WHERE v.id = (SELECT auth.uid()))
$$;
REVOKE EXECUTE ON FUNCTION public.same_cohort_user_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.same_cohort_user_ids() TO authenticated, service_role;

DROP POLICY "Authenticated users can view all profiles" ON public.profiles;
CREATE POLICY "Users read profiles in their own cohort"
  ON public.profiles FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
    OR id IN (SELECT public.same_cohort_user_ids())
  );

DROP POLICY "Authenticated users can view all entries" ON public.push_up_entries;
CREATE POLICY "Users read push-up entries in their own cohort"
  ON public.push_up_entries FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
    OR user_id IN (SELECT public.same_cohort_user_ids())
  );

DROP POLICY "Authenticated users can view counter activities" ON public.counter_activities;
CREATE POLICY "Users read counter activities in their own cohort"
  ON public.counter_activities FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
    OR user_id IN (SELECT public.same_cohort_user_ids())
  );

DROP POLICY "Members read group kettlebell entries when allowed" ON public.kettlebell_entries;
CREATE POLICY "Users read kettlebell entries in their own cohort"
  ON public.kettlebell_entries FOR SELECT TO authenticated
  USING (
    (SELECT public.can_use_kettlebell())
    AND (
      user_id = (SELECT auth.uid())
      OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
      OR user_id IN (SELECT public.same_cohort_user_ids())
    )
  );

-- A trigger, because a CHECK must not depend on the current time.
CREATE FUNCTION public.reject_far_future_entry_date()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.date > (now() AT TIME ZONE 'Europe/Berlin')::date + 1 THEN
    RAISE EXCEPTION 'Entry date cannot be later than tomorrow (Europe/Berlin)' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.reject_far_future_entry_date() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER reject_far_future_push_up_date
  BEFORE INSERT OR UPDATE OF date ON public.push_up_entries
  FOR EACH ROW EXECUTE FUNCTION public.reject_far_future_entry_date();
CREATE TRIGGER reject_far_future_kettlebell_date
  BEFORE INSERT OR UPDATE OF date ON public.kettlebell_entries
  FOR EACH ROW EXECUTE FUNCTION public.reject_far_future_entry_date();