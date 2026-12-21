CREATE TABLE public.app_theme (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  global_theme text NOT NULL DEFAULT 'classic' CHECK (global_theme IN ('classic','midnight','frost')),
  admin_preview_theme text CHECK (admin_preview_theme IN ('classic','midnight','frost')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.app_theme TO anon;
GRANT SELECT, UPDATE ON public.app_theme TO authenticated;
GRANT ALL ON public.app_theme TO service_role;

ALTER TABLE public.app_theme ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read the app theme" ON public.app_theme
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Admins can update the app theme" ON public.app_theme
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::app_role)));

CREATE TRIGGER update_app_theme_updated_at BEFORE UPDATE ON public.app_theme
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.app_theme (id, global_theme, admin_preview_theme) VALUES (true, 'classic', NULL);