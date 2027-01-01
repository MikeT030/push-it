import { useEffect, useState } from "react";
import { workoutLabel } from "@/lib/workouts";

/** Reserved space keeps weekdays aligned, including on rest days. */
const WorkoutMarker = ({ count, cycle }: { count: number; cycle: string }) => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(false);
    let second = 0;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => setVisible(true)); });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, [cycle, count]);
  return <span data-testid="workout-marker" aria-label={workoutLabel(count)} className="h-3 mt-1 flex items-center justify-center text-[10px] leading-none text-[#0ABAB5] transition-opacity duration-[1600ms] motion-reduce:transition-none motion-reduce:!opacity-100" style={{ opacity: visible ? 1 : 0, transitionDuration: "1600ms" }}>
    {count > 1 ? count : count === 1 ? <span className="w-[5px] h-[5px] rounded-full bg-[#0ABAB5]" /> : null}
  </span>;
};
export default WorkoutMarker;
