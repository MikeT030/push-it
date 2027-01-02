CREATE TABLE public.page_layout_settings (id boolean PRIMARY KEY DEFAULT true CHECK (id = true), global_layout text NOT NULL DEFAULT 'classic' CHECK (global_layout IN ('classic','new')), admin_preview boolean NOT NULL DEFAULT true, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, UPDATE ON public.page_layout_settings TO authenticated;
GRANT ALL ON public.page_layout_settings TO service_role;
ALTER TABLE public.page_layout_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read page layout" ON public.page_layout_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins update page layout" ON public.page_layout_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE TRIGGER page_layout_updated_at BEFORE UPDATE ON public.page_layout_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.page_layout_settings (id,global_layout,admin_preview) VALUES (true,'classic',true);