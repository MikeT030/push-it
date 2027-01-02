import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { resolvePageLayout, type PageLayoutSettings } from "@/lib/pageLayout";
export const PAGE_LAYOUT_KEY = ["page-layout-settings"];
export function usePageLayout() {
  const { user } = useAuth();
  const admin = useQuery({ queryKey: ["page-layout-admin", user?.id], enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", user!.id).eq("role", "admin").maybeSingle();
      if (error) throw error;
      return !!data;
    }, staleTime: 30_000, retry: 1 });
  const query = useQuery({
    queryKey: [...PAGE_LAYOUT_KEY, user?.id], enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("page_layout_settings").select("global_layout,admin_preview").eq("id", true).single();
      if (error) throw error;
      return data as PageLayoutSettings;
    }, staleTime: 0, refetchInterval: 5000, refetchOnWindowFocus: true, retry: 1,
  });
  return { ...query, isAdmin: admin.data === true, ready: !admin.isPending && !query.isPending,
    layout: resolvePageLayout(query.isError ? null : query.data, admin.data === true, !admin.isPending && !admin.isError && !query.isPending) };
}
export function useSavePageLayout() {
  const client = useQueryClient();
  return useMutation({ mutationFn: async (patch: Partial<PageLayoutSettings>) => {
    const { data, error } = await supabase.from("page_layout_settings").update(patch).eq("id", true).select("global_layout,admin_preview").single();
    if (error) throw error;
    return data as PageLayoutSettings;
  }, onSuccess: async data => {
    client.setQueriesData({ queryKey: PAGE_LAYOUT_KEY }, data);
    await client.invalidateQueries({ queryKey: PAGE_LAYOUT_KEY });
  }});
}
