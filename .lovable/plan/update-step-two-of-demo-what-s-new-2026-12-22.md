# Update step two of Demo – What's new

## Scope
Change only the “New look” step of the admin demo teaser and its demo-only preview behavior. Leave step one, the real app flows, central theme settings, and saved account data unchanged.

## Theme choices
- Replace the two choices with Classic, Midnight, and Frost, in the same order as the admin theme panel.
- Show three compact selectable cards in one row at 375px. Each contains a swatch using the existing theme tokens: page background, mini glass card, teal bar, and purple bar.
- Put the label and description beneath each swatch: “The original look”, “Deeper and crisper”, and “Light and fresh”. Keep each description on one line with compact sizing.
- Preselect the theme currently displayed when the overlay opens, including the admin preview when active. Use the existing teal selected treatment.

## Preview behavior
- Cycle the large Daily-card preview through Classic → Midnight → Frost, about two seconds per theme, with smooth fades.
- Cycling does not change the app's theme or its selection.
- A tap stops the cycle and holds the large preview on the selected theme, even after going Back and returning to step two.
- Apply the tapped theme to the app immediately using the existing in-memory demo override. Add a roughly 400ms crossfade for demo theme changes only; do not add transitions to ordinary central theme changes.
- Respect reduced motion: no automatic cycling or animated fades; show static previews until a theme is selected.

## Copy and finish
Title: “Choose your look”

Text: “Keep the original, go deeper with Midnight, or switch to the light Frost mode. You can change it anytime in your profile.”

“Let's go” records the selected theme in demo state and closes the overlay. With no tap, record the existing theme without changing it. Seen/reset behavior remains unchanged, and nothing is written to Lovable Cloud or persistent device storage.

The requested profile sentence remains demo copy only: the current theme controls are on Admin, and this request will not add a profile switch.

## Technical details
- Extend the teaser theme options and add a small tested helper for the three-theme cycle and selected-theme hold.
- Update the step-two cards and preview in the existing admin teaser files.
- Keep the transition scoped to the demo picker, using a temporary visual fade rather than changing the shared production theme logic.
- Preserve the existing overlay navigation and step-one preview.

## Verification
- Run the existing helper tests plus tests for all three cycle phases, selected-theme hold, and no-tap completion.
- Check the running demo at 375px and the standard desktop size: all three choices fit, current theme is preselected, cycling stops on tap, the app changes theme, and “Let's go” records the right theme.
- Check Back/Next and reduced motion, and block all writes during the simulated browser check.
- Confirm the latest app checks pass before saving the changes.
