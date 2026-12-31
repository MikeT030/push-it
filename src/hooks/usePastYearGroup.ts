import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { PastYearStanding } from "@/lib/pastYearGroup";

export const usePastYearGroup = (year: number) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["past-year-group", user?.id, year],
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async (): Promise<PastYearStanding[]> => {
      const all: PastYearStanding[] = [];
      // Continue until empty, including when the service cap is below our page size.
      for (;;) {
        const { data, error } = await supabase
          .rpc("past_year_group_standings", { _year: year })
          .range(all.length, all.length + 999);
        if (error) throw error;
        if (!data?.length) return all;
        all.push(...data);
      }
    },
  });
};