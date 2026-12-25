import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useKettlebellPreview } from "@/contexts/KettlebellPreviewContext";
import { effectiveState, kettlebellAccess, type KbAccess, type KbFlag } from "@/lib/kettlebellFlag";

export const KB_FLAG_QUERY_KEY = ["feature-flag", "kettlebell"] as const;

/** The shared kettlebell switch. Until it and the admin check have loaded, access is "none". */
export const useKettlebellFlag = () => {
  const { user } = useAuth();
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const { previewAsRegular, setPreviewAsRegular } = useKettlebellPreview();
  const [now, setNow] = useState(() => new Date());

  const query = useQuery({
    queryKey: KB_FLAG_QUERY_KEY,
    enabled: !!user,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<KbFlag | null> => {
      const { data, error } = await supabase
        .from("feature_flags")
        .select("manual_state, teaser_from, live_from")
        .eq("key", "kettlebell")
        .maybeSingle();
      if (error) throw error;
      return (data as KbFlag | null) ?? null;
    },
  });

  // Scheduled switch times take effect on their own, without a refetch.
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = window.setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const flag = query.data ?? null;
  const effective = effectiveState(flag, now);
  const ready = !!user && !adminLoading && !query.isLoading && !query.isError;
  const access: KbAccess = ready ? kettlebellAccess(effective, isAdmin, isAdmin && previewAsRegular) : "none";
  return { flag, effective, access, isAdmin, now, previewAsRegular: isAdmin && previewAsRegular, setPreviewAsRegular, isLoading: query.isLoading, isError: query.isError };
};
