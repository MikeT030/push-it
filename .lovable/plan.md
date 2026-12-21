# Frost: real glass for cards and navigation

Only Frost changes. Classic and Midnight keep every value they have today. No layout, spacing, text size, animation or logic changes.

## What I found

- Every blur in the app already carries the Safari variant with the same value: the stylesheet rules, the round glass buttons, the two group goal cards and the navigation bar. Nothing is missing today, so step 1 is a safety net rather than a repair.
- Most cards in the app are not blurred at all today. Only three places use the blurred glass card; the rest (Daily, Weekly, Yearly, Calendar, We Push lists, Admin cards) are a plain translucent fill. That is why Frost cards look flat.
- The page background is pinned with a setting that iPhones ignore, so on iOS it would stretch over the whole page length instead of staying fixed.

## 1. Safari support

- Add an automated check that fails if any blur is ever written without its Safari twin with the same value, so this cannot slip later.
- The new Frost glass rules get both variants.
- Limit: I can only test in Chromium here. I will confirm the Safari variant is present in what the app serves, but whether the blur draws on an iPhone is something you need to look at on your device. I will tell you exactly where to look.

## 2. Frost background

- Base `#F3F5F8`, noise stays at 0.04.
- Three soft color blobs behind all content, replacing today's pale blue top-left glow:
  - top left, teal `rgba(10,186,181,0.22)` fading out at 60%, about 70% of the screen width
  - right side at about 40% height, purple `rgba(112,54,255,0.14)`, about 60% of the screen width
  - bottom left, magenta `rgba(186,37,216,0.10)`, about 50% of the screen width
- The blobs stay put while the page scrolls, on iPhone too.
- Full-screen panels (Insights, Push the right way, Player Card, the What's new teaser) and the sign-in screen get the same background, so they match the page.

## 3. Frost cards

- Fill `rgba(255,255,255,0.50)`
- Blur 24px with saturation 1.6
- Border 1px `rgba(255,255,255,0.70)`
- Shadow: a white highlight line along the top edge plus `0 4px 16px rgba(16,24,40,0.06)`
- Applies to all cards, including the ones that are not blurred today.
- Tracks, chips, inner pills and dividers keep their current values.
- A card sitting inside another card keeps today's flat look, so the white does not stack up and blur is not applied twice.

## 4. Frost navigation bar

- Fill `rgba(255,255,255,0.55)`, blur 40px with saturation 1.6
- Top border `rgba(255,255,255,0.80)`
- Shadow `0 -8px 24px rgba(16,24,40,0.06)`
- Same for the demo navigation bar on the Admin page.

## 5. Readability check

- Measure contrast of normal text `#101214` and muted text `#5F6675` on cards that sit over each of the three blobs, on You Push, We Push, Profile and Admin.
- Where muted text falls under 4.5 : 1, raise that card's fill to 0.60. Text colors stay untouched.
- I will report the measured numbers and where 0.60 was needed.

## Good to know

- Blurring every card costs more drawing work than today. On long screens with many cards an older phone may scroll less smoothly in Frost. If you notice that, the blur radius is one value to lower.
- Popovers and dropdown menus stay solid white, as today.

## Technical details

- `src/index.css`, Frost block only:
  - new `--page-gradient` with the three radial gradients; `--panel-image` follows it.
  - a fixed `body::before` layer (`position: fixed; inset: 0; z-index: -1`) carrying noise and blobs in Frost, because iOS ignores `background-attachment: fixed`; the body itself keeps the flat base color in Frost.
  - new tokens `--glass-card-bg: rgba(255,255,255,0.50)`, `--glass-card-border: rgba(255,255,255,0.70)`, `--frost-card-shadow` with the inset highlight; `.bg-card/40` and `.card-glass` get `backdrop-filter` and `-webkit-backdrop-filter: blur(24px) saturate(1.6)`; nested cards excluded by selector.
  - `.app-nav-bar`, `.nav-pill`, `.nav-bar`: new fill, blur, border and shadow.
  - a `.frost-card-strong` rule (fill 0.60) only if the contrast check needs it.
- `src/lib/backdropPrefix.test.js`: scans `src/**/*.css` and `*.tsx` for `backdrop-filter` / `backdropFilter` without a matching `-webkit-` / `WebkitBackdropFilter` value.
- Memory `style/theme-colors.md` updated with the new Frost values.
- Checks: tests, build, then a browser run in Frost (simulated in the test browser, the real setting is not switched) with screenshots and contrast numbers; Classic and Midnight colors probed again to confirm they are unchanged.
