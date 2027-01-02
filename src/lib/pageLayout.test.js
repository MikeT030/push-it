import { describe, test, expect } from "bun:test";
import { resolvePageLayout, avatarOverflow, activityLabel, nextVisibleDiscipline, activeMembersToday, challengeDayLabel } from "./pageLayout";
describe("Page layout rollout", () => {
  test("default keeps regular users Classic and previews New for admins", () => { const s = {global_layout: "classic",admin_preview:true}; expect(resolvePageLayout(s,false)).toBe("classic"); expect(resolvePageLayout(s,true)).toBe("new"); });
  test("global New applies to everyone", () => { for(const admin of [true,false]) expect(resolvePageLayout({global_layout:"new",admin_preview:false},admin)).toBe("new"); });
  test("rollback restores Classic for everyone", () => { for(const admin of [true,false]) expect(resolvePageLayout({global_layout:"classic",admin_preview:false},admin)).toBe("classic"); });
  test("unresolved or failed settings never expose New", () => { expect(resolvePageLayout(null,true)).toBe("classic"); expect(resolvePageLayout({global_layout:"new",admin_preview:true},true,false)).toBe("classic"); });
  test("avatar overflow is the number of hidden members", () => { expect(avatarOverflow(12,5)).toBe("+7"); expect(avatarOverflow(3,5)).toBe(""); });
  test("activity states preserve zero, partial and all-member counts", () => { expect(activityLabel(0,12)).toBe("0 of 12 already pushed today"); expect(activityLabel(5,12)).toBe("5 of 12 already pushed today"); expect(activityLabel(12,12,true)).toBe("12 of 12 already trained today"); });
  test("new group swipes never select Combined and ignore vertical/scroller-like movement", () => { expect(nextVisibleDiscipline("pushups",-60,0)).toBe("kettlebell"); expect(nextVisibleDiscipline("kettlebell",60,0)).toBe("pushups"); expect(nextVisibleDiscipline("pushups",-60,40)).toBe("pushups"); });
});

test("activity counts only positive entries on the displayed date and unique visible members",()=>{
 const profiles=[{id:"a"},{id:"b"},{id:"c"}];
 const entries=[{user_id:"a",date:"2027-01-02",count:1},{user_id:"a",date:"2027-01-02",count:2},{user_id:"b",date:"2027-01-01",count:10},{user_id:"c",date:"2027-01-02",count:0},{user_id:"other",date:"2027-01-02",count:10}];
 expect(activeMembersToday(profiles,entries,"2027-01-02").map(p=>p.id)).toEqual(["a"]);
 expect(activeMembersToday(profiles,[],"2027-01-02")).toEqual([]);
 expect(activeMembersToday(profiles,profiles.map(p=>({user_id:p.id,date:"2027-01-02",minutes:6})),"2027-01-02")).toHaveLength(3);
});
test("day header follows Berlin rollover and the leap-year length",()=>{
 expect(challengeDayLabel(new Date("2026-12-31T23:00:00Z"))).toEqual({day:1,total:365});
 expect(challengeDayLabel(new Date("2027-01-02T12:00:00Z"))).toEqual({day:2,total:365});
 expect(challengeDayLabel(new Date("2028-12-31T12:00:00Z"))).toEqual({day:366,total:366});
});
