import { useState } from "react";
import { X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useKettlebellFlag } from "@/hooks/useKettlebellFlag";
import { showKettlebellExercises } from "@/lib/kettlebellExercises";
import aroundTheBody from "@/assets/kb-0-around-the-body.png.asset.json";
import figure8 from "@/assets/kb-1-figure-8.png.asset.json";
import deadlifts from "@/assets/kb-2-deadlifts.png.asset.json";
import swings from "@/assets/kb-3-swings.png.asset.json";
import twists from "@/assets/kb-4-russian-twists.png.asset.json";
import rows from "@/assets/kb-5-rows.png.asset.json";
import squats from "@/assets/kb-6-goblet-squats.png.asset.json";

const exercises = [
  { name: "Figure 8", areas: "Core, coordination", image: figure8 },
  { name: "Deadlifts", areas: "Hips, hamstrings, lower back", image: deadlifts },
  { name: "Russian Kettlebell Swings", areas: "Hips, glutes, cardio", image: swings },
  { name: "Russian Twists", areas: "Core, rotation · grip break", image: twists },
  { name: "Kettlebell Rows", areas: "Upper back, biceps · 20s left, 20s right", image: rows },
  { name: "Goblet Squats", areas: "Legs, glutes", image: squats },
];

/** Outline icon using the same 24px view box and 2px stroke as the book icon. */
function KettlebellIcon({ className }: { className: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M8 9V6a4 4 0 0 1 8 0v3M10 8V6a2 2 0 0 1 4 0v2" />
    <path d="M12 8a7 7 0 0 1 7 7c0 3-1.5 6-3 6H8c-1.5 0-3-3-3-6a7 7 0 0 1 7-7Z" />
  </svg>;
}

export default function KettlebellExercisesPanel() {
  const { effective, access } = useKettlebellFlag();
  const [open, setOpen] = useState(false);
  if (!showKettlebellExercises(effective, access)) return null;

  return <Sheet open={open} onOpenChange={setOpen}>
    <SheetTrigger asChild>
      <button className="header-action-circle w-11 h-11 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity" aria-label="Open Kettlebell exercises">
        <KettlebellIcon className="w-5 h-5 text-white" />
      </button>
    </SheetTrigger>
    <SheetContent side="bottom" hideCloseButton className="h-[100dvh] w-full max-w-none rounded-none border-none p-0 overflow-y-auto" style={{ backgroundColor: "var(--panel-base, var(--page-base))", backgroundImage: "var(--panel-image, var(--page-noise)), var(--page-gradient)" }}>
      <div className="safe-top page-container pt-6 pb-[calc(3rem_+_env(safe-area-inset-bottom,0px))] max-w-lg mx-auto">
        <div className="flex items-start justify-between gap-3 mb-6 mt-5">
          <div className="flex items-start gap-3 min-w-0">
            <KettlebellIcon className="w-7 h-7 text-white mt-1 shrink-0" />
            <SheetTitle className="text-3xl font-black text-foreground tracking-tight">Kettlebell exercises</SheetTitle>
          </div>
          <button onClick={() => setOpen(false)} className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center border hover:bg-white/5 transition-colors" style={{ borderColor: "var(--surface-border)" }} aria-label="Close">
            <X className="w-5 h-5 text-foreground" />
          </button>
        </div>
        <SheetDescription className="text-sm leading-relaxed mb-6">One round = exercises 1–6, 40s work / 20s rest each. Start with the warm-up.</SheetDescription>
        <div className="space-y-4">
          <section className="card-glass rounded-2xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-8 h-8 shrink-0 rounded-full border border-primary bg-transparent text-primary flex items-center justify-center font-bold">0</span>
              <h3 className="text-lg text-foreground font-semibold">Warm-up</h3>
              <span className="text-sm text-muted-foreground">3–5 min</span>
            </div>
            <div className="rounded-2xl border border-white/60 overflow-hidden" style={{ backgroundColor: "var(--kb-image-plate)", borderColor: "rgba(255, 255, 255, 0.6)" }}>
              <img src={aroundTheBody.url} alt="Around the Body warm-up" loading="lazy" width="1024" height="1024" className="w-full h-auto object-contain" />
            </div>
            <ol className="list-decimal pl-5 space-y-1 text-sm text-muted-foreground mt-3">
              <li>Around the Body – 30s each direction</li>
              <li>Hip hinge without weight – 10 reps</li>
              <li>Bodyweight squats – 10 reps</li>
              <li>Arm circles – 20s forward, 20s backward</li>
            </ol>
          </section>
          {exercises.map((exercise, index) => <section key={exercise.name} className="card-glass rounded-2xl p-4">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-8 h-8 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">{index + 1}</span>
              <h3 className="text-lg text-foreground font-semibold">{exercise.name}</h3>
            </div>
            <div className="rounded-2xl border border-white/60 overflow-hidden" style={{ backgroundColor: "var(--kb-image-plate)", borderColor: "rgba(255, 255, 255, 0.6)" }}>
              <img src={exercise.image.url} alt={`${exercise.name} start and end positions`} loading="lazy" width="1024" height="1024" className="w-full h-auto object-contain" />
            </div>
            <p className="text-sm text-muted-foreground mt-3">{exercise.areas}</p>
          </section>)}
        </div>
      </div>
    </SheetContent>
  </Sheet>;
}
