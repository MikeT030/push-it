CREATE TABLE public.demo_network_claims (
  network_hash text PRIMARY KEY,
  claimed_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.demo_network_claims FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.demo_network_claims TO service_role;
ALTER TABLE public.demo_network_claims ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.demo_network_claims IS 'Keyed hashes of networks that started a public demo in the last 24 hours. Server only: no policies on purpose.';

-- Returns true when the network may start a demo now. The primary key makes simultaneous calls safe.
CREATE FUNCTION public.claim_demo_network(_network_hash text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.demo_network_claims WHERE claimed_at <= now() - interval '24 hours';
  INSERT INTO public.demo_network_claims (network_hash) VALUES (_network_hash)
  ON CONFLICT (network_hash) DO NOTHING;
  RETURN FOUND;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_demo_network(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_demo_network(text) TO service_role;