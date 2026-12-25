import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { crossfadeTheme, useColorTheme, usePersonalTheme } from "@/contexts/ColorThemeContext";
import { supabase } from "@/integrations/supabase/client";
import { useGoalSetThisYear } from "@/hooks/useGoalSetThisYear";
import { useGoalHit } from "@/hooks/useGoalHit";
import { saveTeaserTheme, shouldShowWhatsNew, WHATS_NEW_ID, type TeaserTheme } from "@/lib/whatsNew";
import WhatsNewOverlay from "@/components/admin/whatsnew/WhatsNewOverlay";

/** Opens once per account; dismissal lasts this app session, completion persists across devices. */
const WhatsNewAnnouncement = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const { isSetThisYear } = useGoalSetThisYear();
  const { hit30k, isLoading: goalLoading } = useGoalHit();
  const { colorTheme, setDemoOverride } = useColorTheme();
  const { saveTheme, saving, isSuccess: themeReady } = usePersonalTheme();
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  const [picked, setPicked] = useState<TeaserTheme | null>(null);
  useEffect(() => {
    setDismissedFor(null);
    setPicked(null);
    setDemoOverride(null);
  }, [user?.id, setDemoOverride]);
  const client = useQueryClient();
  const queryKey = ["whats-new-seen", user?.id, WHATS_NEW_ID];
  const seen = useQuery({
    queryKey, enabled: !!user, staleTime: 0, refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase.from("whats_new_seen").select("announcement_id")
        .eq("user_id", user!.id).eq("announcement_id", WHATS_NEW_ID).maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });
  const finish = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to finish the announcement");
      await saveTeaserTheme(picked, saveTheme);
      const { error } = await supabase.from("whats_new_seen").upsert(
        { user_id: user.id, announcement_id: WHATS_NEW_ID },
        { onConflict: "user_id,announcement_id", ignoreDuplicates: true },
      );
      if (error) throw error;
    },
    onSuccess: () => { client.setQueryData(queryKey, true); setDemoOverride(null); setPicked(null); },
    onError: () => toast.error("The announcement could not be completed. Please try again."),
  });
  const eligible = ["/", "/daily", "/group", "/profile", "/admin", "/past-challenges"].includes(pathname);
  const open = !!user && eligible && isSetThisYear && !goalLoading && !hit30k && themeReady && seen.isSuccess
    && dismissedFor !== user.id && shouldShowWhatsNew(new Date(), seen.data);

  return <WhatsNewOverlay open={open} activeTheme={colorTheme} saving={saving || finish.isPending}
    onPickTheme={(theme) => crossfadeTheme(() => { setPicked(theme); setDemoOverride(theme); })}
    onClose={() => {
      if (saving || finish.isPending) return;
      setDismissedFor(user?.id ?? null); setPicked(null); setDemoOverride(null);
    }}
    onFinish={() => { if (!saving && !finish.isPending) finish.mutate(); }} />;
};

export default WhatsNewAnnouncement;