CREATE OR REPLACE VIEW public.user_progress WITH (security_invoker = on) AS
SELECT p.id AS user_id, p.display_name, p.is_test,
  COALESCE(sum(e.count), 0::bigint)::integer AS total_pushups,
  CASE WHEN p.goal_set_year = extract(year from (now() AT TIME ZONE 'Europe/Berlin'))::integer THEN p.yearly_goal ELSE 0 END AS yearly_goal,
  CASE WHEN p.goal_set_year = extract(year from (now() AT TIME ZONE 'Europe/Berlin'))::integer THEN round(COALESCE(sum(e.count), 0::bigint)::numeric / NULLIF(p.yearly_goal, 0)::numeric * 100::numeric, 1) ELSE 0::numeric END AS progress_percent,
  count(DISTINCT e.date)::integer AS days_logged
FROM public.profiles p
LEFT JOIN public.push_up_entries e ON p.id = e.user_id
  AND e.date >= make_date(extract(year from (now() AT TIME ZONE 'Europe/Berlin'))::integer, 1, 1)
  AND e.date < make_date(extract(year from (now() AT TIME ZONE 'Europe/Berlin'))::integer + 1, 1, 1)
GROUP BY p.id, p.yearly_goal, p.goal_set_year, p.display_name, p.is_test;