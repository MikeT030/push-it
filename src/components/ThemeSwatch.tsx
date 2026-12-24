import type { ColorTheme } from "@/lib/colorTheme";

export default function ThemeSwatch({ theme }: { theme: ColorTheme }) {
  return (
    <span data-color-theme={theme} aria-hidden="true" className="theme-scope block w-full h-14 rounded-lg border p-2 mb-2" style={{ borderColor: "var(--surface-border)" }}>
      <span className="flex h-full items-end gap-1.5 rounded border p-1" style={{ background: "var(--glass-card-bg)", borderColor: "var(--glass-card-border)" }}>
        <span className="w-1/3 h-2/3 rounded-sm" style={{ background: "#0ABAB5" }} />
        <span className="w-1/3 h-full rounded-sm" style={{ background: "#7036FF" }} />
      </span>
    </span>
  );
}