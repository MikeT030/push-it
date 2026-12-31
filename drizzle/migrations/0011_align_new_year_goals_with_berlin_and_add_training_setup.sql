DO $$
DECLARE _name text; _definition text;
BEGIN
  FOREACH _name IN ARRAY ARRAY['start_year_with_goal', 'complete_goal_and_set_next'] LOOP
    SELECT pg_get_functiondef(p.oid) INTO _definition FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace AND p.proname = _name;
    _definition := replace(_definition, 'extract(year from current_date)', 'extract(year from (now() at time zone ''Europe/Berlin''))');
    IF _name = 'complete_goal_and_set_next' THEN
      _definition := replace(_definition, 'COALESCE(_completed_at, current_date)', 'COALESCE(_completed_at, (now() at time zone ''Europe/Berlin'')::date)');
    END IF;
    EXECUTE _definition;
  END LOOP;
END $$;
CREATE OR REPLACE FUNCTION public.start_year_with_training(_goal integer, _kb_level text DEFAULT NULL, _kb_workouts integer DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF (_kb_level IS NULL) <> (_kb_workouts IS NULL) THEN RAISE EXCEPTION 'Choose complete kettlebell settings'; END IF;
  IF _kb_level IS NOT NULL THEN
    IF NOT public.can_use_kettlebell() THEN RAISE EXCEPTION 'Kettlebell training is not available yet'; END IF;
    IF _kb_level NOT IN ('beginner', 'athlete', 'expert') OR _kb_workouts NOT IN (2, 3) THEN RAISE EXCEPTION 'Invalid kettlebell settings'; END IF;
  END IF;
  PERFORM public.start_year_with_goal(_goal);
  IF _kb_level IS NOT NULL THEN
    UPDATE public.profiles SET kb_level = _kb_level, kb_workouts_per_week = _kb_workouts, kb_style = 'circuit' WHERE id = auth.uid();
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.start_year_with_training(integer, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_year_with_training(integer, text, integer) TO authenticated, service_role;