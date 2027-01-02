import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import WelcomeShell from "@/components/WelcomeShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useGoalSetThisYear } from "@/hooks/useGoalSetThisYear";
import { useCalendarYear } from "@/hooks/useCalendarYear";
import { useKettlebellFlag } from "@/hooks/useKettlebellFlag";
import { supabase } from "@/integrations/supabase/client";
import { projectedWorkoutCount, trainingOptionTargets, trainingSetupArgs, YEARLY_KB_OPTIONS } from "@/lib/yearlyTrainingSetup";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";
import { toast } from "sonner";

const WelcomePage = () => {
  const { user } = useAuth();
  const year = useCalendarYear();
  const { isSetThisYear } = useGoalSetThisYear();
  const { access } = useKettlebellFlag();
  const [goal, setGoal] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const save = useMutation({
    mutationFn: async (option: typeof YEARLY_KB_OPTIONS[number] | null) => {
      if (!user || !goal) throw new Error("Please choose a push-up goal first");
      const { error } = await supabase.rpc("start_year_with_training", trainingSetupArgs(goal, option));
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all(["push-up-data", "profile-onboarded", "profile-goal-set-year", "goal-hit-30k", "celebration-goal", "past-challenges", "year-end-results", "kettlebell-data"].map(key => queryClient.invalidateQueries({ queryKey: [key, user?.id] })));
      await Promise.all(["group-entries", "group-user-progress", "group-profiles"].map(key => queryClient.invalidateQueries({ queryKey: [key] })));
      toast.success("Goals set. Let's get moving!");
      navigate("/", { replace: true });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (isSetThisYear) return <Navigate to="/" replace />;

  if (goal === null) return <WelcomeShell
    headline={`Your ${year} Challenge`}
    subheadline="First, set your personal push-up goal."
    tiers={[50, 60, 70, 82]}
    mode="absolute"
    showEoyInput
    showBackButton={false}
    contentOffsetY={-12}
    infoText={null}
    confirmLabel="Next"
    onGoalSelected={setGoal}
  />;

  return <div className="min-h-screen bg-background page-container safe-top pt-12 pb-[calc(3rem_+_env(safe-area-inset-bottom,0px))]">
    <div className="w-full max-w-sm mx-auto mt-10 animate-fade-in">
      <div className="text-center mb-8 flex flex-col items-center">
        <img src={kettleBellAsset.url} alt="" className="w-16 h-16 mb-4 brightness-0 invert" />
        <h1 className="font-black text-foreground text-2xl">Add Kettlebell Training</h1>
        <p className="mt-2 text-sm text-muted-foreground">Choose your weekly kettlebell goal for {year}, or skip for now.</p>
        <p className="mt-3 text-sm text-primary">Push-up goal: <span className="font-bold">{goal.toLocaleString()} PU</span></p>
      </div>
      {access === "full" ? <div className="space-y-3">{YEARLY_KB_OPTIONS.map((option, index) => {
        const targets = trainingOptionTargets(option);
        return <button key={option.label} type="button" disabled={save.isPending} aria-pressed={selected === index} onClick={() => setSelected(index)} className={`w-full rounded-2xl p-4 text-left border transition-colors ${selected === index ? "border-primary bg-primary/10" : "border-border bg-card/40"}`}>
          <div className="flex justify-between items-center gap-3">
            <div><p className="text-lg text-foreground"><span className="font-bold">{option.workouts}</span> workouts × {targets.daily} min</p><p className="text-xs text-muted-foreground mt-1">{targets.weekly} min / week</p></div>
            <p className="text-xs text-muted-foreground text-right">≈ <span className="font-bold text-foreground">{projectedWorkoutCount(targets.yearly, targets.daily).toLocaleString()}</span> workouts<br />by Dec 31</p>
          </div>
        </button>;
      })}</div> : <p className="text-sm text-muted-foreground text-center">Kettlebell training isn't available for this account yet. You can continue with push-ups.</p>}
      {access === "full" && <Button variant="outline" className="w-full h-12 mt-4 border-primary bg-primary/10 text-primary" disabled={selected === null || save.isPending} onClick={() => save.mutate(YEARLY_KB_OPTIONS[selected!])}>{save.isPending ? "Saving..." : "Confirm goals"}</Button>}
      <Button variant="outline" className="w-full h-12 mt-3 bg-transparent border-border text-foreground hover:bg-card/40 hover:text-foreground" disabled={save.isPending} onClick={() => save.mutate(null)}>Skip kettlebell & confirm</Button>
      <Button variant="ghost" className="w-full mt-3" disabled={save.isPending} onClick={() => setGoal(null)}>Back to push-up goal</Button>
      <p className="text-center text-xs text-muted-foreground mt-6">Nothing is saved until you confirm. Previous years stay in Past Challenges.</p>
    </div>
  </div>;
};

export default WelcomePage;
