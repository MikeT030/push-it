import { expect, test } from "bun:test";
import { countWorkouts, remainingWorkouts, workoutLabel, workoutProgress } from "./workouts";
const entries = [
  {user_id:"a",date:"2027-01-01",minutes:6},
  {user_id:"a",date:"2027-01-01",minutes:12},
  {user_id:"b",date:"2027-01-01",minutes:18},
  {user_id:"a",date:"2027-01-03",minutes:24},
  {user_id:"b",date:"2027-01-03",minutes:0},
  {user_id:"a",date:"2026-12-31",minutes:18},
];
test("group workouts count positive distinct member-days, not rows or just dates",()=>expect(countWorkouts(entries,"2027-01-01","2027-01-07")).toBe(3));
test("selected daily range counts training members once",()=>expect(countWorkouts(entries,"2027-01-01","2027-01-01")).toBe(2));
test("rest days have no workout marker",()=>expect(countWorkouts(entries,"2027-01-02","2027-01-02")).toBe(0));
test("personal weeks and years count only their positive dates",()=>expect(countWorkouts(entries.filter(e=>e.user_id==="a"),"2027-01-01","2027-12-31")).toBe(2));
test("workout text handles zero, singular and plural",()=>{expect(workoutLabel(0)).toBe("0 workouts");expect(workoutLabel(1)).toBe("1 workout");expect(workoutLabel(3)).toBe("3 workouts");});

test("weekly workout progress uses completed and planned workouts",()=>{expect(workoutProgress(1,2)).toBe(50);expect(workoutProgress(3,2)).toBe(150);expect(workoutProgress(1,0)).toBe(0);});

test("remaining workouts subtract completed workouts and never go below zero",()=>{expect(remainingWorkouts(100,1)).toBe(99);expect(remainingWorkouts(2,3)).toBe(0);});
