import type { CSSProperties } from "react";

/** Same surface as the Insights panel (copied so the demo never edits the live panel). */
export const panelSurface: CSSProperties = {
  backgroundColor: "var(--panel-base, #101214)",
          backgroundImage:
            "var(--panel-image, url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.14 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\"), radial-gradient(ellipse at top left, #0C2544 0%, #101214 90%))",
};
