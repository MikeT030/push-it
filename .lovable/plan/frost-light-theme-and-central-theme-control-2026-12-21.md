# Frost light theme and central theme control

## What I found first

- There is no "Midnight for everyone" toggle today. The Admin page has a Classic / Midnight switch that is remembered only on the device where it was tapped. Everyone else sees Classic.
- So "whatever was set before stays in effect" means: **Theme for everyone starts as Classic**. If your own device is on Midnight right now, it will follow the central setting after this change; set "Admin preview" to Midnight to keep seeing it.
- The browser status bar color was removed at your request earlier. It comes back only while Frost is active.

## 1. Frost theme

A third set of values on the existing central theme variables. Classic and Midnight values are not touched.

- Page: radial gradient top-left `#DCE9F8` 0% → `#F3F5F8` 70%, base `#F3F5F8`, noise 0.04.
- Cards `rgba(255,255,255,0.68)`, glass `rgba(255,255,255,0.82)`, blur 24px, border `rgba(16,18,20,0.08)`, shadow `0 4px 16px rgba(16,24,40,0.06)`.
- Dividers `rgba(16,18,20,0.08)`, tracks `rgba(16,18,20,0.06)`, chips `rgba(16,18,20,0.08)`.
- Text `#101214`, muted text `#5F6675`.
- Pop-ups, menus, sheets and dialogs get light surfaces with dark text so nothing stays dark-on-dark or white-on-white.

## 2. Accents in Frost

- Bars and rings keep Teal `#0ABAB5`, Purple `#7036FF`, Magenta `#BA25D8`, Red `#FF2C2C`, Orange `#FF8C00`.
- Teal as text, active tab text, active borders and links: `#078F8B`. Active selection fill: teal at 12%.
- Empty bar `#E3E6EB`, empty ring `#D9DDE3`.
- Gradient text and accent line unchanged.
- Chart areas: teal or magenta, 25% → 3%.

## 3. Light effects in Frost

- Bar and ring glows: normal blending, about 20% opacity.
- White surface reflex and edge reflex: teal 25% → purple 15%, same timing.
- Mint shimmer: normal blending, 20–35% opacity.
- Flame: same colors and animation, plus shadow `0 2px 8px rgba(255,106,31,0.30)`.

## 4. Navigation and buttons in Frost

- Bottom navigation: `rgba(255,255,255,0.85)` → `rgba(255,255,255,0.65)`, blur 40px, top border `rgba(16,18,20,0.08)`, shadow `inset 0 1px 0 rgba(255,255,255,0.9), 0 -8px 24px rgba(16,24,40,0.06)`.
- Glass buttons: the radial gradient from your brief, border `rgba(16,18,20,0.06)`, blur 6px.

## 5. System UI

- Frost: browser bar color `#F3F5F8` and dark status-bar content. Classic and Midnight: back to today's setting (no forced color, light content).
- Limit: an iPhone home-screen app reads the status-bar style only when it starts, so a theme change shows there after reopening the app.

## 6. Admin theme panel

Replaces the current Classic / Midnight buttons on the Admin page.

- **Theme for everyone**: Classic / Midnight / Frost. Starts as Classic.
- **Admin preview**: Same as everyone / Classic / Midnight / Frost. Starts as Same as everyone.
- Saved centrally. Admins see the preview theme, everyone else the global theme. Open apps pick up a change within about a minute, or right away when the app comes back to the foreground. No redeploy.
- The preview is one shared setting for all admins, not one per admin.
- The sign-in screens use the global theme too. The last known theme is remembered on the device so the app does not flash Classic while loading.
- Only admins can change the setting (enforced on the server).

## 7. Contrast check

After building, I measure text contrast in Frost on You Push, We Push, Welcome and the admin demos, and report the numbers.

Two values from the brief will likely fall short for small text, by my estimate:

- Teal text `#078F8B` on the Frost background: about 3.6 : 1 (4.5 : 1 is the usual minimum for small text; fine for large text and borders).
- Orange `#FF8C00` as small text: about 2.1 : 1. Magenta `#BA25D8`: about 4.4 : 1.

Proposal: bars and rings keep the exact tier colors. Where a tier color is used as small text in Frost, I use a darker text shade of the same hue (orange about `#B45309`, magenta about `#A21CBF`, teal `#078F8B` as you specified). I report every spot that still measures below 4.5 : 1 instead of changing more values on my own.

## Not included

- Brick Breaker and Space Shooter keep their dark playfields.
- No layout, spacing, type size, animation timing, data or logic changes.
- No per-person theme choice in Profile.

## Technical details

- New single-row table `app_theme` (`global_theme`, `admin_preview_theme` nullable), check constraints on the three theme ids, readable by everyone including signed-out visitors, updatable only via `has_role(auth.uid(), 'admin')`. Seeded with `classic` / NULL.
- `src/lib/colorTheme.ts`: theme ids, labels, `resolveTheme(settings, isAdmin)`; tests beside it.
- `ColorThemeContext` reads the table with TanStack Query (60 s refetch, refetch on focus), resolves the theme with `useIsAdmin`, writes `data-color-theme` and a local cache of the last resolved theme; the device-local setter is removed.
- `src/index.css`: `:root[data-color-theme="frost"]` block with the tokens above plus new tokens for teal text, selection fill, empty bar/ring, glow blend/opacity, reflex colors, nav and glass button, flame shadow. Classic and Midnight get today's values for the new tokens so they render unchanged.
- Hard-coded dark-mode colors in components (`text-white`, `#3B404F` tracks, `mix-blend-mode: screen`, white reflex gradients, ring/bar glow) are bound to the tokens, either through the existing override layer in `index.css` or by swapping the literal for the token.
- `index.html` / theme effect: add or remove `<meta name="theme-color">` and switch `apple-mobile-web-app-status-bar-style` by theme.
- New `src/components/admin/ThemePanel.tsx` with two selects, used in `AdminPage.tsx`.
- Checks: tests, build, then a browser pass as admin and as a normal user in all three themes, with screenshots and measured contrast; Classic and Midnight computed colors compared against today's values.
