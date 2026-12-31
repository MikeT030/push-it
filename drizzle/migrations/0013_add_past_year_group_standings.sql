CREATE OR REPLACE FUNCTION public.past_year_group_standings(_year integer)
RETURNS TABLE(user_id uuid, display_name text, total_pushups bigint, final_rank bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
  WITH viewer AS (
    SELECT p.is_test FROM public.profiles p WHERE p.id = auth.uid()
  ), totals AS (
    SELECT p.id AS user_id, p.display_name, SUM(e.count)::bigint AS total_pushups
    FROM public.profiles p
    JOIN viewer v ON p.is_test = v.is_test
    JOIN public.push_up_entries e ON e.user_id = p.id
    WHERE _year BETWEEN 1 AND 9998
      AND _year < EXTRACT(YEAR FROM now() AT TIME ZONE 'Europe/Berlin')::integer
      AND e.date >= make_date(_year, 1, 1)
      AND e.date < make_date(_year + 1, 1, 1)
    GROUP BY p.id, p.display_name
    HAVING SUM(e.count) > 0
  )
  SELECT t.user_id, t.display_name, t.total_pushups,
    RANK() OVER (ORDER BY t.total_pushups DESC) AS final_rank
  FROM totals t
  ORDER BY t.total_pushups DESC, t.display_name NULLS LAST, t.user_id;
$$;
REVOKE ALL ON FUNCTION public.past_year_group_standings(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.past_year_group_standings(integer) TO authenticated, service_role;