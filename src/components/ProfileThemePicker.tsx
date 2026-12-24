import { useAppThemeSettings, useColorTheme, usePersonalTheme } from "@/contexts/ColorThemeContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { COLOR_THEMES, COLOR_THEME_LABEL, isColorTheme } from "@/lib/colorTheme";
import ThemeSwatch from "./ThemeSwatch";

const HINT = { classic: "The original", midnight: "Deeper & crisper", frost: "Light & fresh" };

export default function ProfileThemePicker() {
  const { colorTheme } = useColorTheme();
  const { saveTheme, saving, isLoading, isError } = usePersonalTheme();
  const { data: settings } = useAppThemeSettings();
  const { isAdmin } = useIsAdmin();
  return (
    <section className="bg-card/40 rounded-2xl animate-slide-up p-[10px] border border-[#3B404F]" data-testid="profile-theme-picker">
      <h2 className="text-lg text-foreground mb-[6px]">Theme</h2>
      {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : isError ? <p className="text-sm text-muted-foreground">Your theme could not be loaded. Please reload to try again.</p> : (
        <div role="group" aria-label="Color theme" className="grid grid-cols-3 gap-2">
          {COLOR_THEMES.map((theme) => (
            <button key={theme} type="button" aria-label={COLOR_THEME_LABEL[theme]} aria-pressed={colorTheme === theme} disabled={saving}
              onClick={() => { void saveTheme(theme).catch(() => {}); }}
              className={`min-w-0 rounded-xl border p-1.5 text-center transition-colors ${colorTheme === theme ? "border-[#0ABAB5] bg-[#0ABAB5]/10" : "border-[#3B404F]"}`}>
              <ThemeSwatch theme={theme} />
              <span className={`block text-sm ${colorTheme === theme ? "text-[#0ABAB5]" : "text-foreground"}`}>{COLOR_THEME_LABEL[theme]}</span>
              <span className="block text-[9px] leading-4 whitespace-nowrap text-muted-foreground">{HINT[theme]}</span>
            </button>
          ))}
        </div>
      )}
      {isAdmin && isColorTheme(settings?.admin_preview_theme) && <p className="text-xs text-muted-foreground mt-3">Admin preview is active. Your choice is saved, but the preview stays visible until you turn it off in Admin.</p>}
    </section>
  );
}