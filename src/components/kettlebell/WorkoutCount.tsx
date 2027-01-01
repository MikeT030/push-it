const WorkoutCount = ({ count }: { count: number }) => <><span className="text-foreground font-medium">{count.toLocaleString()}</span> {count === 1 ? "workout" : "workouts"}</>;
export default WorkoutCount;
