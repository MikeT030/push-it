import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react";

export type ColorTheme = "classic" | "midnight";

const STORAGE_KEY = "push-it-color-theme";

const readStoredTheme = (): ColorTheme => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "midnight" ? "midnight" : "classic";
  } catch {
    return "classic";
  }
};

interface ColorThemeContextValue {
  colorTheme: ColorTheme;
  setColorTheme: (theme: ColorTheme) => void;
}

const ColorThemeContext = createContext<ColorThemeContextValue | null>(null);

export const ColorThemeProvider = ({ children }: { children: ReactNode }) => {
  const [colorTheme, setColorTheme] = useState<ColorTheme>(readStoredTheme);

  useLayoutEffect(() => {
    document.documentElement.dataset.colorTheme = colorTheme;
    try {
      localStorage.setItem(STORAGE_KEY, colorTheme);
    } catch {
      // The selected theme still applies when storage is unavailable.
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
