import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, useRef, type ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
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
  /** The theme on screen right now. */
  colorTheme: ColorTheme;
  /** Sets the centrally resolved theme; only `ColorThemeSync` calls this. */
  setColorTheme: (theme: ColorTheme) => void;
  /** Admin demo only: a theme shown on this device until reload. Never saved, never cached. */
  demoOverride: ColorTheme | null;
  setDemoOverride: (theme: ColorTheme | null) => void;
}

const ColorThemeContext = createContext<ColorThemeContextValue | null>(null);

export const ColorThemeProvider = ({ children }: { children: ReactNode }) => {
  const [centralTheme, setColorTheme] = useState<ColorTheme>(readCachedTheme);
  const [demoOverride, setDemoOverride] = useState<ColorTheme | null>(null);
  const colorTheme = demoOverride ?? centralTheme;

  useLayoutEffect(() => {
    document.documentElement.dataset.colorTheme = colorTheme;
    applySystemUi(colorTheme);
  }, [colorTheme]);

  // Only the central theme is remembered for the next start; a demo override ends with the page.
  useLayoutEffect(() => {
    try {
      localStorage.setItem(COLOR_THEME_CACHE_KEY, centralTheme);
    } catch {
      // The theme still applies when storage is unavailable.
    }
  }, [centralTheme]);

  const value = useMemo(
    () => ({ colorTheme, setColorTheme, demoOverride, setDemoOverride }),
    [colorTheme, demoOverride],
  );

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

/** Whole-app crossfade shared by profile preferences and temporary teaser previews. */
export const crossfadeTheme = (update: () => void) => {
  if (document.documentElement.dataset.demoThemeFade === "true" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }
  document.documentElement.dataset.demoThemeFade = "true";
  if (!document.startViewTransition) {
    document.documentElement.dataset.themeColorFade = "true";
    update();
    window.setTimeout(() => {
      delete document.documentElement.dataset.themeColorFade;
      delete document.documentElement.dataset.demoThemeFade;
    }, 400);
    return;
  }
  const transition = document.startViewTransition(() => flushSync(update));
  void transition.finished.catch(() => {}).finally(() => { delete document.documentElement.dataset.demoThemeFade; });
};

export const usePersonalTheme = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { setColorTheme, setDemoOverride } = useColorTheme();
  const { data: settings } = useAppThemeSettings();
  const { isAdmin } = useIsAdmin();
  const queryKey = ["personal-theme", user?.id];
  const query = useQuery({
    queryKey, enabled: !!user, staleTime: 0, refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("theme_preference").eq("id", user!.id).single();
      if (error) throw error;
      return data.theme_preference;
    },
  });
  const mutation = useMutation({
    mutationFn: async (theme: ColorTheme | null) => {
      if (!user) throw new Error("Sign in to save your theme");
      const { data, error } = await supabase.from("profiles").update({ theme_preference: theme })
        .eq("id", user.id).select("theme_preference").single();
      if (error) throw error;
      return data.theme_preference;
    },
    onMutate: async (theme) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<string | null>(queryKey);
      crossfadeTheme(() => {
        queryClient.setQueryData(queryKey, theme);
        setDemoOverride(null);
        setColorTheme(resolveTheme(settings, isAdmin, theme));
      });
      return { previous };
    },
    onSuccess: (saved) => { queryClient.setQueryData(queryKey, saved); },
    onError: (_error, _theme, context) => {
      crossfadeTheme(() => {
        queryClient.setQueryData(queryKey, context?.previous ?? null);
        setDemoOverride(null);
        setColorTheme(resolveTheme(settings, isAdmin, context?.previous));
      });
      toast.error("Your theme could not be saved. Please try again.");
    },
    onSettled: () => { void queryClient.invalidateQueries({ queryKey }); },
  });
  return { ...query, saveTheme: mutation.mutateAsync, saving: mutation.isPending };
};

/** Applies the central theme: admins get the preview theme, everyone else the global one. Renders nothing. */
export const ColorThemeSync = () => {
  const { setColorTheme } = useColorTheme();
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const { data, isSuccess } = useAppThemeSettings();
  const { user } = useAuth();
  const preference = usePersonalTheme();
  const last = useRef<ColorTheme | null>(null);

  useEffect(() => {
    // Keep the cached theme until both the setting and the admin check are known.
    if (!isSuccess || adminLoading || (user && !preference.isSuccess)) return;
    const next = resolveTheme(data, isAdmin, user ? preference.data : null);
    if (last.current !== null && last.current !== next) crossfadeTheme(() => setColorTheme(next));
    else setColorTheme(next);
    last.current = next;
  }, [data, isSuccess, isAdmin, adminLoading, user?.id, preference.data, preference.isSuccess, setColorTheme]);

  return null;
};
