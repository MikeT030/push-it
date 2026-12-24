# Per-user themes

## Scope
Add personal theme preferences and a Profile picker, connect the admin What’s new demo, and rename the global control. Leave training, goals, challenges, step one, and teaser launch rules unchanged.

## Theme preference and precedence
- Add nullable `theme_preference` to the existing profiles table; accept only classic, midnight, frost, or NULL (empty). Existing users start empty and keep the current default.
- Keep existing profile access rules and owner-only updates; change no other saved fields.
- Resolve themes in this order: admin preview for admins → personal preference → Default theme → Classic fallback.
- Read the signed-in user’s preference from Lovable Cloud, apply changes immediately with an approximately 400ms crossfade, and save server-side for subsequent visits and other devices. Respect reduced motion.
- Show an error and restore the previous preference if saving fails. Refetch on focus so other devices receive the saved preference without requiring a manual reload.
- Keep the existing startup cache as a first-paint aid, not the source of the preference.

## Profile picker
- Add a Theme card immediately below Past Challenges using the surrounding profile card style.
- Three cards in one row at 375px: Classic / Midnight / Frost, with real-token backgrounds, mini glass cards, teal and purple bars.
- Descriptions: “The original”, “Deeper & crisper”, “Light & fresh”.
- Mark the effective theme with the teal selection style. Tapping saves and applies immediately.
- An active admin preview remains authoritative; explain this in the picker rather than silently changing the preview setting.

## What’s new demo
- Keep step-two preview taps immediate and temporary.
- “Let’s go” saves the picked theme to the signed-in admin’s preference, clears the temporary preview, marks seen in memory, and closes only after a successful save.
- Without a tap, leave the preference unchanged. Close and Reset clear only temporary demo state, never erase a saved preference.
- Update the demo’s “nothing is saved” message to clarify that theme choices now save, but seen state remains demo-only.
- Do not enable the overlay for regular users or change step one.

## Admin panel
- Rename “Theme for everyone” to “Default theme”.
- Add “Used for users who haven't picked their own theme.”
- Keep global and admin preview controls otherwise unchanged.

## Technical details and checks
- Extend ColorThemeSync / resolveTheme for the account preference and share the save/crossfade path between the profile and demo.
- Reuse token-based theme swatches; keep all theme palette values unchanged.
- Test personal/default/admin precedence, empty and invalid preferences, and save/no-tap demo behavior.
- Check actual saving and reload in a temporary test account, owner-only updates, and independent browser sessions; check 375px and desktop layouts, reduced motion, and failed-save rollback.
- Read the latest app checks and run the existing tests before completion.
