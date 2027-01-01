DROP POLICY "Users read own kettlebell entries when allowed" ON public.kettlebell_entries;
CREATE POLICY "Members read group kettlebell entries when allowed" ON public.kettlebell_entries FOR SELECT TO authenticated USING ((SELECT public.can_use_kettlebell()));
CREATE OR REPLACE VIEW public.group_kettlebell_daily WITH (security_invoker = true) AS SELECT user_id, date, sum(minutes)::integer AS minutes FROM public.kettlebell_entries GROUP BY user_id, date;
GRANT SELECT ON public.group_kettlebell_daily TO authenticated;
COMMENT ON VIEW public.group_kettlebell_daily IS 'Daily kettlebell totals for We Push; caller access is enforced by kettlebell_entries RLS.';