/** Color themes: ids, labels and the rule deciding which one a person sees. */
export const COLOR_THEMES = ["classic", "midnight", "frost"] as const;
export type ColorTheme = (typeof COLOR_THEMES)[number];

export const COLOR_THEME_LABEL: Record<ColorTheme, string> = {
  classic: "Classic",
  midnight: "Midnight",
  frost: "Frost",
};

export const DEFAULT_COLOR_THEME: ColorTheme = "classic";
export const COLOR_THEME_CACHE_KEY = "push-it-color-theme";
export const FROST_BROWSER_BAR_COLOR = "#F3F5F8";

export interface AppThemeSettings {
  global_theme: string | null;
  admin_preview_theme: string | null;
}

export const isColorTheme = (value: unknown): value is ColorTheme =>
  typeof value === "string" && (COLOR_THEMES as readonly string[]).includes(value);

/**
 * Admins see the preview theme when one is set; everyone else sees the global theme.
 * A personal preference wins over the default, but admin preview remains authoritative.
 */
export const resolveTheme = (
  settings: AppThemeSettings | null | undefined, isAdmin: boolean, personalTheme?: string | null,
): ColorTheme => {
  const global = isColorTheme(settings?.global_theme) ? settings.global_theme : DEFAULT_COLOR_THEME;
  if (isAdmin && isColorTheme(settings?.admin_preview_theme)) return settings.admin_preview_theme;
  return isColorTheme(personalTheme) ? personalTheme : global;
};

/** Browser bar color and iOS status-bar style for a theme; null means "no forced bar color". */
export const systemUiFor = (theme: ColorTheme): { themeColor: string | null; statusBarStyle: string } =>
  theme === "frost"
    ? { themeColor: FROST_BROWSER_BAR_COLOR, statusBarStyle: "default" }
    : { themeColor: null, statusBarStyle: "black-translucent" };
