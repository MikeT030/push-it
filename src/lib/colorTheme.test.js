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

  test("turning off admin preview restores the saved personal choice without changing other users' themes", () => {
    const settings = { global_theme: "classic", admin_preview_theme: "midnight" };
    const cleared = { ...settings, admin_preview_theme: null };
    expect(resolveTheme(settings, true, "frost")).toBe("midnight");
    expect(resolveTheme(cleared, true, "frost")).toBe("frost");
    expect(resolveTheme(cleared, false, null)).toBe("classic");
    expect(resolveTheme(cleared, false, "midnight")).toBe("midnight");
  });

  test("a personal theme wins over the default but admin preview takes priority; invalid preferences are ignored", () => {
    const settings = { global_theme: "classic", admin_preview_theme: "midnight" };
    expect(resolveTheme(settings, false, "frost")).toBe("frost");
    expect(resolveTheme(settings, true, "frost")).toBe("midnight");
    expect(resolveTheme(settings, false, null)).toBe("classic");
    expect(resolveTheme(settings, false, "")).toBe("classic");
    expect(resolveTheme({ ...settings, admin_preview_theme: null }, true, "frost")).toBe("frost");
    expect(resolveTheme(settings, true, "bogus")).toBe("midnight");
  });
});

describe("systemUiFor", () => {
  test("Frost uses a light browser bar with dark status-bar content; dark themes force no color", () => {
    expect(systemUiFor("frost")).toEqual({ themeColor: "#F3F5F8", statusBarStyle: "default" });
    expect(systemUiFor("classic")).toEqual({ themeColor: null, statusBarStyle: "black-translucent" });
    expect(systemUiFor("midnight")).toEqual({ themeColor: null, statusBarStyle: "black-translucent" });
  });
});
