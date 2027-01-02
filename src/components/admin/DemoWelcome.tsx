import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { differenceInCalendarDays, endOfYear } from "date-fns";
import { ArrowLeft } from "lucide-react";
import smallCircleIcon from "@/assets/small-circle-icon.svg";
import muscleIcon from "@/assets/muscle-icon.svg";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { projectedWorkoutCount } from "@/lib/yearlyTrainingSetup";
import {
  DEMO_PUSHUP_TIERS,
  demoEoyDaily,
  KB_MIN_PER_WEEK,
  KB_WEEKLY_OPTIONS,
  isValidKbGoal,
  kbHoursPerYear,
  kbMinutesByYearEnd,
  secondaryLabel,
  summaryLine,
} from "@/lib/demoWelcome";

// Admin-only sandbox copy of the welcome flow. In-memory state only: this file must
// never import the backend client, auth, the query client or the router.

type Step = "pushups" | "kettlebell" | "done";

const cardClass = (active: boolean) =>
  cn(
    "w-full rounded-2xl p-4 text-left transition-all border",
    active ? "border-[#0ABAB5] bg-[#0ABAB5]/10" : "border-[#3B404F] bg-card/40 hover:border-[#0ABAB5]/50",
  );
const primaryClass =
  "w-full h-12 mt-4 bg-[#0ABAB5]/10 border-[#0ABAB5] text-[#0ABAB5] hover:bg-[#0ABAB5] hover:text-white active:bg-[#0ABAB5]/25 active:text-white";
const secondaryClass =
  "w-full h-12 mt-3 bg-transparent border-[#3B404F] text-white hover:bg-white/5 hover:text-white active:bg-white/10";

const KettlebellRings = () => (
  <div className="relative w-20 h-20 mb-4">
    <svg viewBox="0 0 80 80" fill="none" className="absolute inset-0 w-full h-full" aria-hidden="true">
      <circle cx="40" cy="40" r="37" stroke="#0ABAB5" strokeWidth="6" />
      <circle cx="40" cy="40" r="27" stroke="#4300FF" strokeWidth="6" />
    </svg>
    <img src={kettleBellAsset.url} alt="" className="absolute inset-0 m-auto w-8 h-8 brightness-0 invert" />
  </div>
);

const Header = ({ icon, title, subtitle, daysRemaining }: { icon: ReactNode; title: string; subtitle: string; daysRemaining: number }) => (
  <div className="text-center mb-8 flex flex-col items-center">
    {icon}
    <h1 className="font-black text-white text-2xl">{title}</h1>
    <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
    <p className="mt-1 text-xs text-muted-foreground/70">
      <span className="font-bold">{daysRemaining}d</span> remaining in {new Date().getFullYear()}
    </p>
  </div>
);

const Footer = () => (
  <p className="text-center text-muted-foreground/50 text-xs mt-8 flex items-center justify-center gap-1">
    You can change this anytime <img src={muscleIcon} alt="" className="w-4 h-4 inline" />
  </p>
);

const DemoWelcome = () => {
  const [step, setStep] = useState<Step>("pushups");
  const [selected, setSelected] = useState<number | "custom" | "eoy" | null>(null);
  const [customValue, setCustomValue] = useState("");
  const [eoyValue, setEoyValue] = useState("");
  const [pushupGoal, setPushupGoal] = useState<number | null>(null);
  const [kbSelected, setKbSelected] = useState<number | "custom" | null>(null);
  const [kbCustom, setKbCustom] = useState("");
  const [kbGoal, setKbGoal] = useState<number | null>(null);

  // Bring the new screen's top into view when the step changes (not on first render).
  const rootRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    rootRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [step]);

  const daysRemaining = useMemo(() => {
    const today = new Date();
    return Math.max(1, differenceInCalendarDays(endOfYear(today), today) + 1);
  }, []);

  const eoyDaily = demoEoyDaily(Number(eoyValue) || 0, daysRemaining);
  const dailyValue =
    selected === "eoy" ? eoyDaily : selected === "custom" ? Math.max(0, Math.floor(Number(customValue) || 0)) : typeof selected === "number" ? selected : 0;
  const hasPushupChoice = dailyValue > 0 && (selected !== "eoy" || eoyDaily <= 1000);

  const kbCustomMinutes = Math.max(0, Math.floor(Number(kbCustom) || 0));
  const kbValue = kbSelected === "custom" ? kbCustomMinutes : typeof kbSelected === "number" ? kbSelected : 0;
  const kbValid = kbSelected !== null && isValidKbGoal(kbValue);

  const restart = () => {
    setStep("pushups");
    setSelected(null);
    setCustomValue("");
    setEoyValue("");
    setPushupGoal(null);
    setKbSelected(null);
    setKbCustom("");
    setKbGoal(null);
  };

  const projection = (minutes: number, minutesPerWorkout = 18) => (
    <span className="text-right shrink-0">
      <span className="block text-xs text-muted-foreground whitespace-nowrap">
        ≈ <span className="font-bold text-white">{projectedWorkoutCount(kbMinutesByYearEnd(minutes, daysRemaining), minutesPerWorkout).toLocaleString()}</span> workouts<br />by Dec 31
      </span>
      <span className="block text-[11px] text-muted-foreground/70 whitespace-nowrap mt-0.5">
        ≈ <span className="font-bold">{kbHoursPerYear(minutes).toLocaleString()}</span> h / year
      </span>
    </span>
  );

  return (
    <div ref={rootRef} className="w-full max-w-sm mx-auto py-4 scroll-mt-24" data-testid="demo-welcome">
      {step === "pushups" && (
        <div className="animate-fade-in">
          <Header
            icon={<img src={smallCircleIcon} alt="" className="w-20 h-20 mb-4" />}
            title="Welcome to the Team"
            subtitle="Set your personal push-up goal for the rest of the year."
            daysRemaining={daysRemaining}
          />
          <div className="space-y-3">
            {DEMO_PUSHUP_TIERS.map((tier) => {
              const isActive = selected === tier;
              return (
                <button key={tier} type="button" onClick={() => setSelected(tier)} aria-pressed={isActive} className={cardClass(isActive)}>
                  <div className="flex items-baseline justify-between">
                    <span className={cn("text-lg", isActive ? "text-[#0ABAB5]" : "text-white")}>
                      <span className="font-bold">{tier}</span> PU / day
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ≈ <span className="font-bold text-white">{(tier * daysRemaining).toLocaleString()}</span> by Dec 31
                    </span>
                  </div>
                </button>
              );
            })}
            <div role="button" tabIndex={-1} onClick={() => setSelected("custom")} className={cn(cardClass(selected === "custom"), "cursor-pointer")}>
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-center gap-2 flex-1">
                  <Input
                    type="number"
                    min={1}
                    max={9999}
                    inputMode="numeric"
                    aria-label="Your push-ups per day"
                    value={customValue}
                    onChange={(e) => {
                      setCustomValue(e.target.value);
                      setSelected("custom");
                    }}
                    onFocus={() => setSelected("custom")}
                    placeholder="Your #"
                    className={cn(
                      "h-9 w-24 bg-transparent border-0 border-b text-foreground placeholder:text-muted-foreground px-0 font-bold",
                      selected === "custom" ? "border-[#0ABAB5]" : "border-[#EEEEEE]",
                    )}
                  />
                  <span className={cn("text-sm", selected === "custom" ? "text-[#0ABAB5]" : "text-white")}>PU / day</span>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  ≈{" "}
                  <span className="font-bold text-white">
                    {(selected === "custom" ? dailyValue * daysRemaining : 0).toLocaleString()}
                  </span>{" "}
                  by Dec 31
                </span>
              </div>
            </div>
            <div role="button" tabIndex={-1} onClick={() => setSelected("eoy")} className={cn(cardClass(selected === "eoy"), "cursor-pointer")}>
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-center gap-2 flex-1">
                  <Input
                    type="number"
                    min={1}
                    max={999999}
                    inputMode="numeric"
                    aria-label="Your end-of-year push-up goal"
                    value={eoyValue}
                    onChange={(e) => {
                      setEoyValue(e.target.value);
                      setSelected("eoy");
                    }}
                    onFocus={() => setSelected("eoy")}
                    placeholder="Your goal"
                    className={cn(
                      "h-9 w-28 bg-transparent border-0 border-b text-foreground placeholder:text-muted-foreground px-0 font-bold",
                      selected === "eoy" ? "border-[#0ABAB5]" : "border-[#EEEEEE]",
                    )}
                  />
                  <span className={cn("text-sm", selected === "eoy" ? "text-[#0ABAB5]" : "text-white")}>PU / EOY</span>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  ≈ <span className="font-bold text-white">{(selected === "eoy" ? eoyDaily : 0).toLocaleString()}</span> PU / day
                </span>
              </div>
              {selected === "eoy" && eoyDaily > 1000 && <p className="text-xs text-destructive mt-2">That would need more than 1,000 PU a day — pick a lower goal.</p>}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={!hasPushupChoice}
            onClick={() => {
              setPushupGoal(dailyValue);
              setKbGoal(null);
              setStep("done");
            }}
            className={primaryClass}
          >
            Confirm goal
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setPushupGoal(hasPushupChoice ? dailyValue : null);
              setStep("kettlebell");
            }}
            className={secondaryClass}
          >
            {secondaryLabel(hasPushupChoice)}
          </Button>
          <Footer />
        </div>
      )}

      {step === "kettlebell" && (
        <div className="animate-fade-in relative">
          <button
            type="button"
            onClick={() => setStep("pushups")}
            aria-label="Back to push-up goal"
            className="absolute left-0 top-0 w-10 h-10 rounded-full flex items-center justify-center border border-[#3B404F] hover:bg-white/5 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <Header
            icon={<KettlebellRings />}
            title="Add Kettlebell Training"
            subtitle="Set your weekly kettlebell goal. One workout = 18 min (6 exercises × 3 rounds, 40s work / 20s rest)."
            daysRemaining={daysRemaining}
          />
          <div className="space-y-3">
            {KB_WEEKLY_OPTIONS.map(({ minutes }) => {
              const minutesPerWorkout = minutes === 72 ? 24 : 18;
              const workouts = minutes / minutesPerWorkout;
              const isActive = kbSelected === minutes;
              return (
                <button key={minutes} type="button" onClick={() => setKbSelected(minutes)} aria-pressed={isActive} className={cardClass(isActive)}>
                  <div className="flex items-center justify-between gap-3">
                    <span>
                      <span className={cn("block text-lg whitespace-nowrap", isActive ? "text-[#0ABAB5]" : "text-white")}>
                        <span className="font-bold">{workouts}</span> {workouts === 1 ? "workout" : "workouts"} × {minutesPerWorkout} min
                      </span>
                      <span className="block text-xs text-muted-foreground mt-0.5">{minutes} min / week</span>
                    </span>
                    {projection(minutes, minutesPerWorkout)}
                  </div>
                </button>
              );
            })}
            <div role="button" tabIndex={-1} onClick={() => setKbSelected("custom")} className={cn(cardClass(kbSelected === "custom"), "cursor-pointer")}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Input
                    type="number"
                    min={KB_MIN_PER_WEEK}
                    max={999}
                    inputMode="numeric"
                    aria-label="Your kettlebell minutes per week"
                    value={kbCustom}
                    onChange={(e) => {
                      setKbCustom(e.target.value);
                      setKbSelected("custom");
                    }}
                    onFocus={() => setKbSelected("custom")}
                    placeholder="Your #"
                    className={cn(
                      "h-9 w-[4.25rem] shrink-0 bg-transparent border-0 border-b text-foreground placeholder:text-muted-foreground px-0 font-bold",
                      kbSelected === "custom" ? "border-[#0ABAB5]" : "border-[#EEEEEE]",
                    )}
                  />
                  <span className={cn("text-sm whitespace-nowrap", kbSelected === "custom" ? "text-[#0ABAB5]" : "text-white")}>min / week</span>
                </div>
                {projection(kbSelected === "custom" ? kbCustomMinutes : 0)}
              </div>
              {kbSelected === "custom" && kbCustom !== "" && !isValidKbGoal(kbCustomMinutes) && (
                <p className="text-xs text-destructive mt-2">Minimum is {KB_MIN_PER_WEEK} min / week (1 workout).</p>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={!kbValid}
            onClick={() => {
              setKbGoal(kbValue);
              setStep("done");
            }}
            className={primaryClass}
          >
            Confirm goal
          </Button>
          {pushupGoal !== null && (
            <button
              type="button"
              onClick={() => {
                setKbGoal(null);
                setStep("done");
              }}
              className="block mx-auto mt-4 text-sm text-muted-foreground underline underline-offset-4 hover:text-white"
            >
              Skip for now
            </button>
          )}
          <Footer />
        </div>
      )}

      {step === "done" && (
        <div className="animate-fade-in text-center flex flex-col items-center">
          <img src={smallCircleIcon} alt="" className="w-20 h-20 mb-4" />
          <h1 className="font-black text-white text-2xl">Goals set</h1>
          <p className="mt-3 text-sm text-white" data-testid="demo-welcome-summary">
            {summaryLine({ pushupsPerDay: pushupGoal, kbMinPerWeek: kbGoal })}
          </p>
          {kbGoal !== null && <p className="mt-1 text-xs text-muted-foreground">Training style: Circuit</p>}
          <p className="mt-1 text-xs text-muted-foreground/70">Demo only — nothing was saved.</p>
          <Button type="button" variant="outline" onClick={restart} className={primaryClass}>
            Restart demo
          </Button>
        </div>
      )}
    </div>
  );
};

export default DemoWelcome;
