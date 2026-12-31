import type { KbAccess, KbFlagState } from "./kettlebellFlag";

/** The guide follows tab access except the explicit emergency-off requirement. */
export const showKettlebellExercises = (state: KbFlagState, access: KbAccess) =>
  state !== "off" && access !== "none";
