import { useState, useEffect, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import smallCircleIcon from "@/assets/small-circle-icon.svg";
import muscleIcon from "@/assets/muscle-icon.svg";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Fireworks from "./Fireworks";
import { useGoalSetThisYear } from "@/hooks/useGoalSetThisYear";
import { challengeDaysRemaining, yearEndIso, yearStartIso } from "@/lib/challengeYear";
import { useCalendarYear } from "@/hooks/useCalendarYear";

export type WelcomeShellProps = {
  headline: ReactNode;
  subheadline?: string;
  tiers: number[];
  infoText?: ReactNode;
  /** 'absolute': goal = projectedTotal. 'additive': goal = currentTotal + projectedTotal. */
  mode: "absolute" | "additive";
  showFireworks?: boolean;
  fireworksDelayMs?: number;
  showBackButton?: boolean;
  backButtonClassName?: string;
  successToast?: string;
  onConfirmRedirect?: string;
  contentOffsetY?: number;
  /** The goal just reached — marked as celebrated when the user confirms a new goal. */
  celebratedGoal?: number;
  /** Shows a close (X) button in the upper-right corner, like the Insights screen. */
  showCloseButton?: boolean;
  onClose?: () => void;
  /** Adds an input card where the user types an end-of-year total goal. */
  showEoyInput?: boolean;
  /** Presentation marker for the saved daily goal on recalibration only. */
  currentDailyGoal?: number;
  /** Live onboarding can collect a goal before saving both disciplines together. */
  onGoalSelected?: (goal: number) => void;
  confirmLabel?: string;
};

const DEFAULT_INFO = (
  <>
    If you push daily, you will make progress quickly, and what once seemed unreachable will be just a warm-up. But don't overdo it. Please watch your health and check out <span className="text-[#0ABAB5]">How to push-up</span>.
  </>
);

const WelcomeShell = ({
  headline,
  subheadline = "Set your personal push-up goal for the rest of the year.",
  tiers,
  infoText = DEFAULT_INFO,
  mode,
  showFireworks = false,
  fireworksDelayMs = 5000,
  showBackButton = true,
  backButtonClassName,
  successToast = "Goal locked in. Let's push!",
  onConfirmRedirect = "/",
  contentOffsetY = 0,
  celebratedGoal,
  showCloseButton = false,
  onClose,
  showEoyInput = false,
  currentDailyGoal,
  onGoalSelected,
  confirmLabel = "Confirm goal",
}: WelcomeShellProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isSetThisYear } = useGoalSetThisYear();
  const thisYear = useCalendarYear();
  const [selected, setSelected] = useState<number | "custom" | "eoy" | null>(null);
  const [customValue, setCustomValue] = useState("");
  const [eoyValue, setEoyValue] = useState("");
  const [currentTotal, setCurrentTotal] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRest, setShowRest] = useState(!showFireworks);

  // Load the user's all-time total once so the EOY card can convert live.
  useEffect(() => {
    if (!showEoyInput || !user) return;
    let cancelled = false;
    supabase
      .from("push_up_entries")
      .select("count")
      .eq("user_id", user.id)
      .gte("date", yearStartIso(thisYear))
      .lte("date", yearEndIso(thisYear))
      .then(({ data }) => {
        if (cancelled) return;
        setCurrentTotal(
          (data ?? []).reduce((sum, e) => sum + (Number(e.count) || 0), 0),
        );
      });
    return () => {
      cancelled = true;
    };
  }, [showEoyInput, user, thisYear]);

  useEffect(() => {
    if (!showFireworks) return;
    const t = window.setTimeout(() => setShowRest(true), fireworksDelayMs);
    return () => window.clearTimeout(t);
  }, [showFireworks, fireworksDelayMs]);

  const daysRemaining = challengeDaysRemaining();

  const dailyValue =
    selected === "custom"
      ? Math.max(0, Math.floor(Number(customValue) || 0))
      : typeof selected === "number"
        ? selected
        : 0;

  const projectedTotal = dailyValue * daysRemaining;

  const eoyGoal = Math.max(0, Math.floor(Number(eoyValue) || 0));
  const eoyRemaining = Math.max(0, eoyGoal - (currentTotal ?? 0));
  const eoyDaily = Math.ceil(eoyRemaining / daysRemaining);
  const eoyInvalid =
    selected === "eoy" &&
    (currentTotal === null || eoyGoal <= currentTotal || eoyDaily > 1000);

  const handleConfirm = async () => {
    if (!user) return;
    if (selected === "eoy") {
      if (eoyInvalid) {
        toast.error("Please enter a valid end-of-year goal");
        return;
      }
    } else if (dailyValue <= 0) {
      toast.error("Please choose a daily push-up goal");
      return;
    }
    setIsSubmitting(true);
    try {
      let goal: number;
      if (selected === "eoy") {
        // Save the typed end-of-year total exactly as the yearly goal.
        goal = Math.min(999999, eoyGoal);
      } else {
        goal = projectedTotal;
        if (mode === "additive") {
          const { data: entries, error: entriesError } = await supabase
            .from("push_up_entries")
            .select("count")
            .eq("user_id", user.id)
            .gte("date", yearStartIso(thisYear))
            .lte("date", yearEndIso(thisYear));
          if (entriesError) {
            toast.error(entriesError.message);
            return;
          }
          const currentTotal = (entries ?? []).reduce(
            (sum, e) => sum + (Number(e.count) || 0),
            0,
          );
          goal = currentTotal + projectedTotal;
        }
        goal = Math.min(999999, goal);
      }
      if (onGoalSelected) {
        onGoalSelected(goal);
        return;
      }
      const { error } = celebratedGoal
        ? await supabase.rpc("complete_goal_and_set_next", {
            _reached_goal: celebratedGoal,
            _next_goal: goal,
          })
        : !isSetThisYear
          ? // New year (or first goal): archive the finished year, then start fresh.
            await supabase.rpc("start_year_with_goal", { _goal: goal })
          : await supabase
            .from("profiles")
            .update({
              yearly_goal: goal,
              onboarded: true,
              goal_set_year: thisYear,
            })
            .eq("id", user.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["push-up-data", user.id] });
      await queryClient.invalidateQueries({ queryKey: ["profile-onboarded", user.id] });
      await queryClient.invalidateQueries({ queryKey: ["profile-goal-set-year", user.id] });
      await queryClient.invalidateQueries({ queryKey: ["goal-hit-30k", user.id] });
      await queryClient.invalidateQueries({ queryKey: ["past-challenges", user.id] });
      await queryClient.invalidateQueries({ queryKey: ["year-end-results", user.id] });
      await queryClient.refetchQueries({ queryKey: ["goal-hit-30k", user.id] });
      toast.success(successToast);
      navigate(onConfirmRedirect);
    } finally {
      setIsSubmitting(false);
    }
  };

  const tierTotal = (tier: number) => tier * daysRemaining;
  const customTotal = selected === "custom" ? projectedTotal : 0;
  const currentGoalBadge = (
    <span className="absolute left-1/2 top-1 -translate-x-1/2 scale-[0.8] origin-top rounded-full border border-primary bg-background px-3 py-0.5 text-xs font-normal text-primary whitespace-nowrap">
      Current goal
    </span>
  );

  return (
    <div
      className={cn(
        "relative min-h-screen bg-background flex flex-col items-center page-container safe-top pt-12 pb-[calc(3rem_+_env(safe-area-inset-bottom,0px))]",
        showFireworks && "overflow-hidden",
      )}
    >
      {showFireworks && (
        <Fireworks className="pointer-events-none fixed inset-0 w-screen h-screen z-0" />
      )}

      {showCloseButton && (
        <button
          type="button"
          onClick={onClose ?? (() => navigate("/"))}
          disabled={isSubmitting}
          className="absolute right-4 sm:right-6 z-20 w-10 h-10 rounded-full flex items-center justify-center border border-[#3B404F] hover:bg-white/5 transition-colors disabled:opacity-50"
          style={{ top: "calc(env(safe-area-inset-top, 20px) + 20px)" }}
          aria-label="Close"
        >
          <X className="w-5 h-5 text-foreground" />
        </button>
      )}

      <div
        className={cn(
          "w-full max-w-sm mt-10",
          showFireworks ? "relative z-10" : "animate-fade-in",
        )}
        style={contentOffsetY ? { transform: `translateY(${contentOffsetY}px)` } : undefined}
      >
        {/* Header */}
        <div
          className={cn(
            "text-center mb-8 flex flex-col items-center",
            showFireworks && "animate-fade-in",
          )}
        >
          <img src={smallCircleIcon} alt="" className="w-20 h-20 mb-4" />
          <h1 className="font-black text-white text-2xl">{headline}</h1>
          {showRest && (
            <>
              <p
                className={cn(
                  "mt-2 text-sm",
                  showFireworks
                    ? "text-white animate-fade-in"
                    : "text-muted-foreground",
                )}
              >
                {subheadline}
              </p>
              <p
                className={cn(
                  "mt-1 text-xs",
                  showFireworks
                    ? "text-white animate-fade-in"
                    : "text-muted-foreground/70",
                )}
              >
                <span className="font-bold">{daysRemaining}d</span> remaining in{" "}
                {thisYear}
              </p>
            </>
          )}
        </div>

        {showRest && (
          <div className={cn(showFireworks && "animate-fade-in -mt-[14px]")}>
            {/* Tier options */}
            <div className="space-y-3">
              {tiers.map((tier) => {
                const total = tierTotal(tier);
                const isActive = selected === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setSelected(tier)}
                    className={cn(
                      "relative w-full rounded-2xl p-4 text-left transition-all border",
                      isActive
                        ? "border-[#0ABAB5] bg-[#0ABAB5]/10"
                        : "border-[#3B404F] bg-card/40 hover:border-[#0ABAB5]/50",
                    )}
                  >
                    {currentDailyGoal === tier && currentGoalBadge}
                    <div className="flex items-baseline justify-between">
                      <span
                        className={cn(
                          "text-lg",
                          isActive ? "text-[#0ABAB5]" : "text-white",
                        )}
                      >
                        <span className="font-bold">{tier}</span> PU / day
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ≈{" "}
                        <span className="font-bold text-white">
                          {total.toLocaleString()}
                        </span>{" "}
                        by Dec 31
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* Custom option */}
              <button
                type="button"
                onClick={() => setSelected("custom")}
                className={cn(
                  "relative w-full rounded-2xl p-4 text-left transition-all border",
                  selected === "custom"
                    ? "border-[#0ABAB5] bg-[#0ABAB5]/10"
                    : "border-[#3B404F] bg-card/40 hover:border-[#0ABAB5]/50",
                )}
              >
                {currentDailyGoal !== undefined && !tiers.includes(currentDailyGoal) && currentGoalBadge}
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-center gap-2 flex-1">
                    <Input
                      type="number"
                      min={1}
                      max={9999}
                      inputMode="numeric"
                      value={customValue}
                      onChange={(e) => {
                        setCustomValue(e.target.value);
                        setSelected("custom");
                      }}
                      onFocus={() => setSelected("custom")}
                      placeholder="Your #"
                      className={cn(
                        "h-9 w-24 bg-transparent border-0 border-b text-foreground placeholder:text-muted-foreground px-0 font-bold",
                        selected === "custom"
                          ? "border-[#0ABAB5]"
                          : "border-[#EEEEEE]",
                      )}
                    />
                    <span
                      className={cn(
                        "text-sm",
                        selected === "custom" ? "text-[#0ABAB5]" : "text-white",
                      )}
                    >
                      PU / day
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    ≈{" "}
                    <span className="font-bold text-white">
                      {customTotal.toLocaleString()}
                    </span>{" "}
                    by Dec 31
                  </span>
                </div>
              </button>

              {/* End-of-year goal option */}
              {showEoyInput && (
                <button
                  type="button"
                  onClick={() => setSelected("eoy")}
                  className={cn(
                    "w-full rounded-2xl p-4 text-left transition-all border",
                    selected === "eoy"
                      ? "border-[#0ABAB5] bg-[#0ABAB5]/10"
                      : "border-[#3B404F] bg-card/40 hover:border-[#0ABAB5]/50",
                  )}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex items-center gap-2 flex-1">
                      <Input
                        type="number"
                        min={1}
                        max={999999}
                        inputMode="numeric"
                        value={eoyValue}
                        onChange={(e) => {
                          setEoyValue(e.target.value);
                          setSelected("eoy");
                        }}
                        onFocus={() => setSelected("eoy")}
                        placeholder="Your goal"
                        aria-label="Your end-of-year push-up goal"
                        className={cn(
                          "h-9 w-28 bg-transparent border-0 border-b text-foreground placeholder:text-muted-foreground px-0 font-bold",
                          selected === "eoy"
                            ? "border-[#0ABAB5]"
                            : "border-[#EEEEEE]",
                        )}
                      />
                      <span
                        className={cn(
                          "text-sm",
                          selected === "eoy" ? "text-[#0ABAB5]" : "text-white",
                        )}
                      >
                        PU / EOY
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      ≈{" "}
                      <span className="font-bold text-white">
                        {(selected === "eoy" ? eoyDaily : 0).toLocaleString()}
                      </span>{" "}
                      PU / day
                    </span>
                  </div>
                  {selected === "eoy" && eoyInvalid && eoyGoal > 0 && (
                    <p className="text-xs text-destructive mt-2">
                      {currentTotal !== null && eoyGoal <= currentTotal
                        ? `You've already logged ${currentTotal.toLocaleString()} — pick a higher goal.`
                        : "That would need more than 1,000 PU a day — pick a lower goal."}
                    </p>
                  )}
                </button>
              )}
            </div>

            {/* Info text */}
            {infoText && (
              <p className="text-xs text-muted-foreground mt-8 leading-relaxed">
                {infoText}
              </p>
            )}

            {/* Confirm */}
            <Button
              type="button"
              variant="outline"
              onClick={handleConfirm}
              disabled={
                isSubmitting ||
                selected === null ||
                (selected === "eoy" ? eoyInvalid : dailyValue <= 0)
              }
              className="w-full h-12 mt-4 bg-[#0ABAB5]/10 border-[#0ABAB5] text-[#0ABAB5] hover:bg-[#0ABAB5] hover:text-white active:bg-[#0ABAB5]/25 active:text-white"
            >
              {isSubmitting ? "Saving..." : confirmLabel}
            </Button>

            {showBackButton && (
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/")}
                disabled={isSubmitting}
                className={cn("w-full h-8 mt-3 bg-transparent border-white text-white hover:bg-white hover:text-black active:bg-white active:text-black", backButtonClassName)}
              >
                Back with no changes
              </Button>
            )}

            <p className="text-center text-muted-foreground/50 text-xs mt-8 flex items-center justify-center gap-1">
              You can change this anytime{" "}
              <img src={muscleIcon} alt="" className="w-4 h-4 inline" />
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default WelcomeShell;
