CREATE TABLE public.feature_flags (
  key text PRIMARY KEY,
  manual_state text NOT NULL DEFAULT 'off' CHECK (manual_state IN ('off','admin','teaser','live')),
  teaser_from timestamptz,
  live_from timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.feature_flags TO authenticated;
GRANT ALL ON public.feature_flags TO service_role;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read feature flags" ON public.feature_flags
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can update feature flags" ON public.feature_flags
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE TRIGGER update_feature_flags_updated_at BEFORE UPDATE ON public.feature_flags
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.feature_flags (key, manual_state, teaser_from, live_from) VALUES
  ('kettlebell', 'admin', timestamptz '2026-12-25 00:00 Europe/Berlin', timestamptz '2027-01-01 00:00 Europe/Berlin');

CREATE FUNCTION public.kettlebell_effective_state() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT COALESCE((
    SELECT CASE
      WHEN manual_state = 'off' THEN 'off'
      WHEN live_from IS NOT NULL AND live_from <= now() THEN 'live'
      WHEN teaser_from IS NOT NULL AND teaser_from <= now() THEN 'teaser'
      ELSE manual_state END
    FROM public.feature_flags WHERE key = 'kettlebell'), 'off')
$$;

CREATE FUNCTION public.can_use_kettlebell() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT auth.uid() IS NOT NULL
    AND (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.kettlebell_effective_state() = 'live')
$$;
REVOKE EXECUTE ON FUNCTION public.kettlebell_effective_state() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.can_use_kettlebell() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.kettlebell_effective_state() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_use_kettlebell() TO authenticated, service_role;

CREATE TABLE public.kettlebell_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date date NOT NULL,
  minutes integer NOT NULL DEFAULT 0 CHECK (minutes >= 0 AND minutes <= 1440),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kettlebell_entries TO authenticated;
GRANT ALL ON public.kettlebell_entries TO service_role;
ALTER TABLE public.kettlebell_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own kettlebell entries when allowed" ON public.kettlebell_entries
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.can_use_kettlebell()));
CREATE POLICY "Users add own kettlebell entries when allowed" ON public.kettlebell_entries
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND (select public.can_use_kettlebell()));
CREATE POLICY "Users update own kettlebell entries when allowed" ON public.kettlebell_entries
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.can_use_kettlebell()))
  WITH CHECK (user_id = (select auth.uid()) AND (select public.can_use_kettlebell()));
CREATE POLICY "Users delete own kettlebell entries when allowed" ON public.kettlebell_entries
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.can_use_kettlebell()));
CREATE TRIGGER update_kettlebell_entries_updated_at BEFORE UPDATE ON public.kettlebell_entries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.profiles
  ADD COLUMN kb_level text NOT NULL DEFAULT 'beginner' CHECK (kb_level IN ('beginner','athlete','expert')),
  ADD COLUMN kb_style text NOT NULL DEFAULT 'circuit' CHECK (kb_style IN ('circuit','sets')),
  ADD COLUMN kb_workouts_per_week integer NOT NULL DEFAULT 2 CHECK (kb_workouts_per_week IN (2,3));