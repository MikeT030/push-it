import { describe, expect, test } from "bun:test";
import { resolveTheme, systemUiFor } from "./colorTheme";

describe("resolveTheme", () => {
  test("everyone sees the global theme; Classic when nothing is set", () => {
    expect(resolveTheme(null, false)).toBe("classic");
    expect(resolveTheme({ global_theme: "frost", admin_preview_theme: null }, false)).toBe("frost");
    expect(resolveTheme({ global_theme: "bogus", admin_preview_theme: null }, false)).toBe("classic");
  });

  test("only admins see the admin preview theme", () => {
    const settings = { global_theme: "classic", admin_preview_theme: "frost" };
    expect(resolveTheme(settings, true)).toBe("frost");
    expect(resolveTheme(settings, false)).toBe("classic");
  });

  test("admin preview 'same as everyone' follows the global theme", () => {
    expect(resolveTheme({ global_theme: "midnight", admin_preview_theme: null }, true)).toBe("midnight");
  });
});

describe("systemUiFor", () => {
  test("Frost uses a light browser bar with dark status-bar content; dark themes force no color", () => {
    expect(systemUiFor("frost")).toEqual({ themeColor: "#F3F5F8", statusBarStyle: "default" });
    expect(systemUiFor("classic")).toEqual({ themeColor: null, statusBarStyle: "black-translucent" });
    expect(systemUiFor("midnight")).toEqual({ themeColor: null, statusBarStyle: "black-translucent" });
  });
});
