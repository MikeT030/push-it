import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import {
  COLOR_THEME_CACHE_KEY, DEFAULT_COLOR_THEME, isColorTheme, resolveTheme, systemUiFor,
  type AppThemeSettings, type ColorTheme,
} from "@/lib/colorTheme";

export type { ColorTheme };
export const APP_THEME_QUERY_KEY = ["app-theme"] as const;

/** Last theme this device resolved, so the app does not flash Classic while the central setting loads. */
const readCachedTheme = (): ColorTheme => {
  try {
    const cached = localStorage.getItem(COLOR_THEME_CACHE_KEY);
    return isColorTheme(cached) ? cached : DEFAULT_COLOR_THEME;
  } catch {
    return DEFAULT_COLOR_THEME;
  }
};

const applySystemUi = (theme: ColorTheme) => {
  const { themeColor, statusBarStyle } = systemUiFor(theme);
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColor) {
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = themeColor;
  } else {
    meta?.remove();
  }
  document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.setAttribute("content", statusBarStyle);
};

interface ColorThemeContextValue {
  colorTheme: ColorTheme;
  setColorTheme: (theme: ColorTheme) => void;
}

const ColorThemeContext = createContext<ColorThemeContextValue | null>(null);

export const ColorThemeProvider = ({ children }: { children: ReactNode }) => {
  const [colorTheme, setColorTheme] = useState<ColorTheme>(readCachedTheme);

  useLayoutEffect(() => {
    document.documentElement.dataset.colorTheme = colorTheme;
    applySystemUi(colorTheme);
    try {
      localStorage.setItem(COLOR_THEME_CACHE_KEY, colorTheme);
    } catch {
      // The theme still applies when storage is unavailable.
    }
  }, [colorTheme]);

  const value = useMemo(() => ({ colorTheme, setColorTheme }), [colorTheme]);

  return <ColorThemeContext.Provider value={value}>{children}</ColorThemeContext.Provider>;
};

export const useColorTheme = () => {
  const context = useContext(ColorThemeContext);
  if (!context) throw new Error("useColorTheme must be used within a ColorThemeProvider");
  return context;
};

/** The central theme setting, shared by the sync below and the admin panel. */
export const useAppThemeSettings = () =>
  useQuery({
    queryKey: APP_THEME_QUERY_KEY,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<AppThemeSettings | null> => {
      const { data, error } = await supabase
        .from("app_theme").select("global_theme, admin_preview_theme").maybeSingle();
      if (error) throw error;
      return data ?? null;
    },
  });

/** Applies the central theme: admins get the preview theme, everyone else the global one. Renders nothing. */
export const ColorThemeSync = () => {
  const { setColorTheme } = useColorTheme();
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const { data, isSuccess } = useAppThemeSettings();

  useEffect(() => {
    // Keep the cached theme until both the setting and the admin check are known.
    if (!isSuccess || adminLoading) return;
    setColorTheme(resolveTheme(data, isAdmin));
  }, [data, isSuccess, isAdmin, adminLoading, setColorTheme]);

  return null;
};
