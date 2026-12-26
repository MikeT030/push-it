import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { APP_THEME_QUERY_KEY, useAppThemeSettings, usePersonalTheme } from "@/contexts/ColorThemeContext";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { COLOR_THEMES, COLOR_THEME_LABEL, isColorTheme, resolveTheme } from "@/lib/colorTheme";
import ThemeSwatch from "./ThemeSwatch";

const HINT = { classic: "The original", midnight: "Deeper & crisper", frost: "Light & fresh" };

export default function ProfileThemePicker() {
  const { data: personalTheme, saveTheme, saving, isLoading, isError } = usePersonalTheme();
  const { data: settings } = useAppThemeSettings();
  const { isAdmin } = useIsAdmin();
  const queryClient = useQueryClient();
  const selectedTheme = resolveTheme(settings, false, personalTheme);
  const clearPreview = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.from("app_theme")
        .update({ admin_preview_theme: null }).eq("id", true)
        .select("global_theme, admin_preview_theme").single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => { queryClient.setQueryData(APP_THEME_QUERY_KEY, data); },
    onError: () => { toast.error("Admin preview could not be turned off. Please try again."); },
    onSettled: () => { void queryClient.invalidateQueries({ queryKey: APP_THEME_QUERY_KEY }); },
  });
  return (
    <section className="bg-card/40 rounded-2xl animate-slide-up p-[10px] border border-[#3B404F]" data-testid="profile-theme-picker">
      <h2 className="text-lg text-foreground mb-[6px]">Theme</h2>
      {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : isError ? <p className="text-sm text-muted-foreground">Your theme could not be loaded. Please reload to try again.</p> : (
        <div role="group" aria-label="Color theme" className="grid grid-cols-3 gap-2">
          {COLOR_THEMES.map((theme) => (
            <button key={theme} type="button" aria-label={COLOR_THEME_LABEL[theme]} aria-pressed={selectedTheme === theme} disabled={saving || clearPreview.isPending}
              onClick={() => { void saveTheme(theme).catch(() => {}); }}
              className={`min-w-0 rounded-xl border p-1.5 text-center transition-colors ${selectedTheme === theme ? "border-[#0ABAB5] bg-[#0ABAB5]/10" : "border-[#3B404F]"}`}>
              <ThemeSwatch theme={theme} />
              <span className={`block text-sm ${selectedTheme === theme ? "text-[#0ABAB5]" : "text-foreground"}`}>{COLOR_THEME_LABEL[theme]}</span>
              <span className="block text-[9px] leading-4 whitespace-nowrap text-muted-foreground">{HINT[theme]}</span>
            </button>
          ))}
        </div>
      )}
      {isAdmin && isColorTheme(settings?.admin_preview_theme) && (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-muted-foreground">Admin preview is showing {COLOR_THEME_LABEL[settings.admin_preview_theme]}. The highlighted card is your personal choice. Turn off the preview to see it.</p>
          <button type="button" disabled={clearPreview.isPending || saving || isLoading || isError}
            onClick={() => clearPreview.mutate()}
            className="min-h-11 rounded-lg border border-[#3B404F] px-3 py-2 text-sm text-foreground disabled:opacity-50">
            {clearPreview.isPending ? "Turning off…" : "Turn off admin preview"}
          </button>
          <p className="text-xs text-muted-foreground">This turns off the shared preview for all admins. The default theme and everyone's personal choices stay unchanged.</p>
        </div>
      )}
    </section>
  );
}