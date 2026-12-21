# Demo – What's new (feature teaser overlay)

## What you get

A new collapsed section **Demo – What's new** on the Admin page, placed next to Demo Welcome, with two buttons:

- **Open feature teaser** opens the overlay on top of the Admin page.
- **Reset seen state** clears the demo's "seen" mark and returns the app to the theme set under Admin → Theme.

A small status line shows "Seen: yes / no" and which theme the teaser picked, so you can see what the demo recorded.

## Overlay

- Opens and closes like the Insights panel: the same full-screen sheet sliding up from the bottom, the same background, the same round close button top right.
- Two steps with page dots at the bottom.
- Moving between steps: **Next** button, swipe left / right, and a **Back** arrow on step 2.
- The close button ends the teaser at either step. Closing this way does **not** mark it as seen; only **Let's go** does.
- Fits a 375px wide phone: the preview shrinks to the space left over, title, text, dots and button always stay on screen.

## Step 1: Kettlebell training

- Title: "New: Kettlebell training"
- Text: "Log your kettlebell workouts next to your push-ups. Every minute counts toward your total: 1 min = 10 PU."
- Preview, looping about every 4 seconds: a small copy of the You Push Daily card with the Push-ups | Kettlebell tabs.
  1. A touch dot appears and swipes left.
  2. The card slides from Push-ups to Kettlebell.
  3. The touch dot taps PUMP IT once, and the number goes from 0 to 6 min.
  4. The card slides back and the loop restarts.
- The preview cannot be tapped and uses fixed sample numbers.
- Button: **Next**

## Step 2: New look

- Title: "New: Midnight & Frost"
- Text: "Pick your style: a deeper, crisper dark mode or a fresh light mode. You can change it anytime in your profile."
- Preview, looping about every 4 seconds: the same small Daily card crossfading between Midnight and Frost (background, card, text colors), drawn with the real theme colors.
- Below it: two cards side by side, **Midnight** and **Frost**, each with a small color swatch. Tapping one switches the whole app behind the overlay right away.
- Button: **Let's go** closes the overlay and marks the teaser as seen.

## Reduced motion

With "reduce motion" turned on in the phone or browser, the loops are replaced by two still pictures side by side:

- Step 1: Push-ups tab at 0 next to Kettlebell tab at 6 min.
- Step 2: the card in Midnight next to the card in Frost.

## Demo-only rules

- "Seen" lives only in the open page. A reload clears it. Nothing is stored for your account.
- The theme you tap in step 2 applies only on your device while the page is open. It does not change "Theme for everyone" or "Admin preview", and nobody else sees it. A reload or **Reset seen state** returns to the central theme.
- No real user sees the teaser. Nothing opens automatically.

## Prepared for launch, switched off

These rules are built and tested now, but nothing in the live app uses them yet:

- Show rule: the teaser appears on the first app open on or after Jan 1, 2027, 00:00 Europe/Berlin, if that person has not seen it.
- A personal theme, when someone has one, wins over the central theme for that person.

Storing "seen" and the personal theme per account needs two new fields on each profile. I leave those out for now, because you asked for no changes to production data; they are a small step when you want to go live.

## Points to know

- The step 2 text says "You can change it anytime in your profile", but the profile has no theme switch today (you moved it to Admin). The demo keeps your text. Going live would need a theme choice in the profile.
- Step 2 offers Midnight and Frost only. Classic stays reachable through Admin → Theme.
- Insights, You Push, the kettlebell tab and the three themes look and behave as before.

## Technical details

- `src/lib/whatsNew.ts`: `WHATS_NEW_FROM` (2027-01-01T00:00 Europe/Berlin), `shouldShowWhatsNew(now, seen)`, step and swipe helpers. Tests in `src/lib/whatsNew.test.js`.
- `src/lib/colorTheme.ts`: `resolveTheme` gets an optional third argument `personalTheme` that wins when valid. Existing callers pass nothing, so the result is unchanged. Tests added.
- `src/contexts/ColorThemeContext.tsx`: an in-memory `demoOverride` (never persisted, not written to the theme cache) that wins while set; `ColorThemeSync` keeps resolving the central theme underneath.
- `src/components/kettlebell/DisciplinePanel.tsx`: the Daily card moves into an exported `DailyDisciplineCard` with identical markup, so the teaser previews use the real card. The tab bar from `DisciplineTabs` is exported the same way.
- `src/index.css`: theme token blocks also match a `.theme-scope[data-color-theme]` wrapper, so a preview can show a theme other than the app's; checked with the app in Classic, Midnight and Frost. Keyframes for the touch dot, slide and crossfade.
- `src/components/admin/DemoWhatsNew.tsx` (trigger card, local state) and `src/components/admin/whatsnew/WhatsNewOverlay.tsx` (Sheet with the Insights panel's classes and `--panel-*` tokens). No backend client, no auth. Wired into `AdminPage.tsx` through `DemoAccordion`.
- AGENTS.md: the theme rule gains the demo override exception; one rule for the teaser demo.
- Checks: tests, then a browser run as a temporary admin at 375px in all paths (next, back, swipe, close, Let's go, reset, theme tap, reduced motion), confirming no write requests.
