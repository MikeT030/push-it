CREATE TABLE public.whats_new_seen (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 announcement_id text NOT NULL,
 seen_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id, announcement_id)
);
GRANT SELECT, INSERT ON public.whats_new_seen TO authenticated;
GRANT ALL ON public.whats_new_seen TO service_role;
ALTER TABLE public.whats_new_seen ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own announcement completion" ON public.whats_new_seen FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Record own announcement completion" ON public.whats_new_seen FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);