import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { APP_THEME_QUERY_KEY, useAppThemeSettings } from "@/contexts/ColorThemeContext";
import {
  COLOR_THEMES, COLOR_THEME_LABEL, DEFAULT_COLOR_THEME, isColorTheme, type AppThemeSettings, type ColorTheme,
} from "@/lib/colorTheme";

const SAME_AS_EVERYONE = "same";

/** Admin control for the central color theme: one theme for everyone plus an admin-only preview. */
const ThemePanel = () => {
  const { data, isLoading, isError } = useAppThemeSettings();
  const queryClient = useQueryClient();

  const save = async (patch: { global_theme?: ColorTheme; admin_preview_theme?: ColorTheme | null }) => {
    const { data: saved, error } = await supabase
      .from("app_theme").update(patch).eq("id", true)
      .select("global_theme, admin_preview_theme").maybeSingle();
    if (error || !saved) {
      toast.error("Theme setting could not be saved");
      queryClient.invalidateQueries({ queryKey: APP_THEME_QUERY_KEY });
      return;
    }
    queryClient.setQueryData(APP_THEME_QUERY_KEY, saved as AppThemeSettings);
    toast.success("Theme setting saved");
  };

  const globalTheme = isColorTheme(data?.global_theme) ? data.global_theme : DEFAULT_COLOR_THEME;
  const preview = isColorTheme(data?.admin_preview_theme) ? data.admin_preview_theme : SAME_AS_EVERYONE;
  const trigger = "mt-1 h-10 rounded-lg border-[#3B404F] bg-transparent";

  return (
    <div className="bg-card/40 rounded-2xl mt-6 animate-slide-up p-[10px] border border-[#3B404F] space-y-3" style={{ animationDelay: "0.02s" }} data-testid="theme-panel">
      <h2 className="text-lg text-foreground font-semibold">Theme</h2>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : isError || !data ? (
        <p className="text-sm text-muted-foreground">The theme setting could not be loaded.</p>
      ) : (
        <>
          <div>
            <label htmlFor="theme-global" className="text-[11px] text-muted-foreground">Default theme</label>
            <Select value={globalTheme} onValueChange={(v) => { if (isColorTheme(v)) save({ global_theme: v }); }}>
              <SelectTrigger id="theme-global" className={trigger}><SelectValue /></SelectTrigger>
              <SelectContent>
                {COLOR_THEMES.map((t) => <SelectItem key={t} value={t}>{COLOR_THEME_LABEL[t]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground">Used for users who haven't picked their own theme.</p>
          <div>
            <label htmlFor="theme-admin-preview" className="text-[11px] text-muted-foreground">Admin preview</label>
            <Select value={preview} onValueChange={(v) => save({ admin_preview_theme: isColorTheme(v) ? v : null })}>
              <SelectTrigger id="theme-admin-preview" className={trigger}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={SAME_AS_EVERYONE}>Same as everyone</SelectItem>
                {COLOR_THEMES.map((t) => <SelectItem key={t} value={t}>{COLOR_THEME_LABEL[t]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <p className="text-sm text-muted-foreground">
            Admins see the preview theme. Otherwise, personal choices take priority over the default.
          </p>
        </>
      )}
    </div>
  );
};

export default ThemePanel;
