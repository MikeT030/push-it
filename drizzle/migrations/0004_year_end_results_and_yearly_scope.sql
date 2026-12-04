CREATE TABLE public.year_end_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  challenge_year integer NOT NULL CHECK (challenge_year BETWEEN 2020 AND 2100),
  goal integer CHECK (goal IS NULL OR goal > 0),
  final_total integer NOT NULL DEFAULT 0,
  goal_reached boolean,
  average_pushups integer NOT NULL DEFAULT 0,
  best_day_count integer NOT NULL DEFAULT 0,
  best_day_date date,
  days_logged integer NOT NULL DEFAULT 0,
  best_streak integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, challenge_year)
);
GRANT SELECT ON public.year_end_results TO authenticated;
GRANT ALL ON public.year_end_results TO service_role;
ALTER TABLE public.year_end_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own year-end results" ON public.year_end_results
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.archive_year_result(_user_id uuid, _year integer, _goal integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _start date := make_date(_year, 1, 1); _end date := make_date(_year, 12, 31);
  _total integer; _days integer; _avg integer; _bc integer; _bd date; _streak integer;
BEGIN
  SELECT COALESCE(sum(count),0)::integer, count(*) FILTER (WHERE count > 0)::integer,
         COALESCE(round(avg(count) FILTER (WHERE count > 0)),0)::integer
    INTO _total, _days, _avg
  FROM public.push_up_entries WHERE user_id = _user_id AND date BETWEEN _start AND _end;
  SELECT count, date INTO _bc, _bd FROM public.push_up_entries
  WHERE user_id = _user_id AND date BETWEEN _start AND _end AND count > 0
  ORDER BY count DESC, date ASC LIMIT 1;
  SELECT COALESCE(max(n),0)::integer INTO _streak FROM (
    SELECT count(*) n FROM (SELECT date - (row_number() OVER (ORDER BY date))::integer g
      FROM public.push_up_entries WHERE user_id = _user_id AND date BETWEEN _start AND _end AND count > 0) d
    GROUP BY g) s;
  INSERT INTO public.year_end_results (user_id, challenge_year, goal, final_total, goal_reached,
    average_pushups, best_day_count, best_day_date, days_logged, best_streak)
  VALUES (_user_id, _year, _goal, _total, CASE WHEN _goal IS NULL THEN NULL ELSE _total >= _goal END,
    _avg, COALESCE(_bc,0), _bd, _days, _streak)
  ON CONFLICT (user_id, challenge_year) DO NOTHING;
END; $$;
REVOKE ALL ON FUNCTION public.archive_year_result(uuid, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.archive_year_result(uuid, integer, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.start_year_with_goal(_goal integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _year integer := extract(year from current_date)::integer;
  _set_year integer; _old_goal integer; _y integer;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF _goal IS NULL OR _goal <= 0 OR _goal > 999999 THEN RAISE EXCEPTION 'Invalid goal'; END IF;
  SELECT goal_set_year, yearly_goal INTO _set_year, _old_goal FROM public.profiles WHERE id = _uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Profile not found'; END IF;
  IF _set_year = _year THEN RAISE EXCEPTION 'This year''s goal is already set'; END IF;
  -- Archive every earlier year with activity or a known goal; only the last goal year has a reliable goal.
  FOR _y IN
    SELECT DISTINCT yr FROM (
      SELECT extract(year from date)::integer yr FROM public.push_up_entries WHERE user_id = _uid AND date < make_date(_year,1,1)
      UNION SELECT _set_year WHERE _set_year IS NOT NULL AND _set_year < _year
    ) t
  LOOP
    PERFORM public.archive_year_result(_uid, _y, CASE WHEN _y = _set_year THEN _old_goal ELSE NULL END);
  END LOOP;
  UPDATE public.profiles SET yearly_goal = _goal, goal_set_year = _year, celebrated_goal = 0, onboarded = true
  WHERE id = _uid;
END; $$;
REVOKE ALL ON FUNCTION public.start_year_with_goal(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_year_with_goal(integer) TO authenticated, service_role;

CREATE OR REPLACE VIEW public.user_progress WITH (security_invoker = on) AS
SELECT p.id AS user_id, p.display_name, p.is_test,
  (COALESCE(sum(e.count), 0::bigint))::integer AS total_pushups,
  p.yearly_goal,
  round((COALESCE(sum(e.count), 0::bigint))::numeric / NULLIF(p.yearly_goal, 0)::numeric * 100::numeric, 1) AS progress_percent,
  (count(DISTINCT e.date))::integer AS days_logged
FROM public.profiles p
LEFT JOIN public.push_up_entries e ON p.id = e.user_id
  AND e.date >= date_trunc('year', current_date)::date
GROUP BY p.id, p.yearly_goal, p.display_name, p.is_test;