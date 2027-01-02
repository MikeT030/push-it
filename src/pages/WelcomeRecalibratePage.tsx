import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { toast } from "sonner";
import WelcomeShell from "@/components/WelcomeShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useCalendarYear } from "@/hooks/useCalendarYear";
import { useKettlebellFlag } from "@/hooks/useKettlebellFlag";
import { usePushUpData } from "@/hooks/usePushUpData";
import { supabase } from "@/integrations/supabase/client";
import { kbTargets, type KbLevel } from "@/lib/kettlebell";
import { recalibrationPatch } from "@/lib/recalibrateTraining";
import { YEARLY_KB_OPTIONS, trainingOptionTargets, projectedWorkoutCount } from "@/lib/yearlyTrainingSetup";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";

const WelcomeRecalibratePage = () => {
  const { user } = useAuth();
  const { dailyTarget, isLoaded } = usePushUpData();
  const year = useCalendarYear();
  const { access } = useKettlebellFlag();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [goal, setGoal] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const currentPlan = useQuery({
    queryKey: ["recalibration-kettlebell-plan", user?.id],
    enabled: !!user && access === "full",
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles")
        .select("kb_level, kb_workouts_per_week").eq("id", user!.id).single();
      if (error) throw error;
      return kbTargets(data.kb_level as KbLevel, data.kb_workouts_per_week);
    },
  });
  const save = useMutation({
    mutationFn: async (plan: typeof YEARLY_KB_OPTIONS[number] | null) => {
      if (!user || goal === null) throw new Error("Please choose a push-up goal first");
      if (plan && access !== "full") throw new Error("Kettlebell training is not available yet");
      const { error } = await supabase.from("profiles")
        .update(recalibrationPatch(goal, year, plan)).eq("id", user.id).select("id").single();
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all(["push-up-data", "profile-onboarded", "profile-goal-set-year", "goal-hit-30k", "celebration-goal", "kettlebell-data", "recalibration-kettlebell-plan"]
        .map(key => queryClient.invalidateQueries({ queryKey: [key, user?.id] })));
      await Promise.all(["group-entries", "group-user-progress", "group-profiles"]
        .map(key => queryClient.invalidateQueries({ queryKey: [key] })));
      toast.success("Goal recalibrated. Keep pushing!");
      navigate("/");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return <>
  {/* Keep the push-up choice mounted so Back retains the custom daily input. */}
  <div hidden={goal !== null}>
  <WelcomeShell
    headline={
      <>
        Recalibrate Your
        <br />
        Daily Push-Ups
      </>
    }
    tiers={[50, 60, 70, 82]}
    currentDailyGoal={isLoaded ? dailyTarget : undefined}
    mode="additive"
    showEoyInput
    successToast="Goal recalibrated. Keep pushing!"
    contentOffsetY={-12}
    showCloseButton
    confirmLabel="Next"
    backButtonClassName="h-12"
    onGoalSelected={setGoal}
  />
  </div>
  {goal !== null && <div className="relative min-h-screen bg-background page-container safe-top pt-12 pb-[calc(3rem_+_env(safe-area-inset-bottom,0px))]">
    <button type="button" aria-label="Close" disabled={save.isPending} onClick={() => navigate("/")}
      className="absolute right-4 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center border border-border disabled:opacity-50"
      style={{ top: "calc(env(safe-area-inset-top, 20px) + 20px)" }}><X className="w-5 h-5 text-foreground" /></button>
    <div className="w-full max-w-sm mx-auto mt-10 animate-fade-in">
      <div className="text-center mb-8 flex flex-col items-center">
        <img src={kettleBellAsset.url} alt="" className="w-16 h-16 mb-4 brightness-0 invert" />
        <h1 className="font-black text-foreground text-2xl">Recalibrate Your<br />Kettlebell Plan</h1>
        <p className="mt-2 text-sm text-muted-foreground">Choose your weekly workout plan, or keep your current plan.</p>
        <p className="mt-3 text-sm text-primary">Push-up goal: <span className="font-bold">{goal.toLocaleString()} PU</span></p>
      </div>
      {access === "full" ? <>
        {currentPlan.isLoading && <p className="text-sm text-muted-foreground mb-4">Loading your current plan...</p>}
        {currentPlan.isError && <p className="text-sm text-destructive mb-4">Your current plan could not be loaded. Keeping it will leave it unchanged.</p>}
        {currentPlan.data && <p className="text-sm text-muted-foreground mb-4">Current plan: <span className="font-bold">{currentPlan.data.weekly} min</span> / week · <span className="font-bold">{currentPlan.data.daily} min</span> per workout</p>}
        <div className="space-y-3">{YEARLY_KB_OPTIONS.map((option, index) => {
          const targets = trainingOptionTargets(option);
          return <button key={option.label} type="button" disabled={save.isPending} aria-pressed={selected === index} onClick={() => setSelected(index)}
            className={`w-full rounded-2xl p-4 text-left border transition-colors ${selected === index ? "border-primary bg-primary/10" : "border-border bg-card/40"}`}>
            <div className="flex justify-between items-center gap-3">
              <div><p className="text-lg text-foreground"><span className="font-bold">{option.workouts}</span> workouts × {targets.daily} min</p><p className="text-xs text-muted-foreground mt-1">{targets.weekly} min / week</p></div>
              <p className="text-xs text-muted-foreground text-right">≈ <span className="font-bold text-foreground">{projectedWorkoutCount(targets.yearly, targets.daily).toLocaleString()}</span> workouts<br />by Dec 31</p>
            </div>
          </button>;
        })}</div>
        <Button variant="outline" className="w-full h-12 mt-4 border-primary bg-primary/10 text-primary" disabled={selected === null || save.isPending}
          onClick={() => save.mutate(YEARLY_KB_OPTIONS[selected!])}>{save.isPending ? "Saving..." : "Confirm goals"}</Button>
      </> : <p className="text-sm text-muted-foreground text-center">Kettlebell training isn't available for this account yet. Your current plan will stay unchanged.</p>}
      <Button variant="outline" className="w-full h-12 mt-3 bg-transparent border-border text-foreground hover:bg-card/40 hover:text-foreground" disabled={save.isPending}
        onClick={() => save.mutate(null)}>{save.isPending ? "Saving..." : "Keep kettlebell plan & confirm"}</Button>
      <Button variant="ghost" className="w-full mt-3" disabled={save.isPending} onClick={() => setGoal(null)}>Back to push-up goal</Button>
      <Button variant="ghost" className="w-full" disabled={save.isPending} onClick={() => navigate("/")}>Back with no changes</Button>
      <p className="text-center text-xs text-muted-foreground mt-6">Nothing is saved until you confirm. Logged workouts and past challenges stay unchanged.</p>
    </div>
  </div>}
  </>;
};

export default WelcomeRecalibratePage;
