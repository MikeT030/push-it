import { test, expect } from "bun:test";
import { readOnlyAction, todayMembers } from "./previewRules";
test("read-only preview never calls persistence, even with keyboard or held-button arguments", () => {
  let writes = 0; const persist = () => writes++;
  for (const input of [persist, { key: "Enter", persist }, { type: "pointerdown", persist }]) readOnlyAction(input);
  expect(writes).toBe(0);
});
test("today lists members by today's value only and retains empty members for All", () => {
  const members = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }, { id: "e" }];
  const rows = todayMembers(members, [{ user_id: "a", date: "2027-01-01", count: 1000 }, { user_id: "b", date: "2027-01-02", count: 60 }, { user_id: "c", date: "2027-01-02", count: 100 }], "2027-01-02");
  expect(rows.map(r => r.profile.id)).toEqual(["c", "b", "a", "d", "e"]);
  expect(rows.slice(0, 4).map(r => r.total)).toEqual([100, 60, 0, 0]);
  expect(rows.length).toBe(5);
});
