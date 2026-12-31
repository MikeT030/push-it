import { expect, test } from "bun:test";
import { kettlebellAccess } from "./kettlebellFlag";
import { showKettlebellExercises } from "./kettlebellExercises";

test("off hides the exercise guide even for admins", () => {
  expect(showKettlebellExercises("off", kettlebellAccess("off", true))).toBe(false);
});
test("admin-only guide is visible only to an eligible admin", () => {
  expect(showKettlebellExercises("admin", kettlebellAccess("admin", true))).toBe(true);
  expect(showKettlebellExercises("admin", kettlebellAccess("admin", false))).toBe(false);
  expect(showKettlebellExercises("admin", kettlebellAccess("admin", true, true))).toBe(false);
});
test("teaser and live allow the guide for regular users and admins", () => {
  for (const state of ["teaser", "live"]) for (const admin of [false, true]) {
    expect(showKettlebellExercises(state, kettlebellAccess(state, admin))).toBe(true);
  }
});
test("unavailable access never shows the guide", () => {
  expect(showKettlebellExercises("live", "none")).toBe(false);
});
