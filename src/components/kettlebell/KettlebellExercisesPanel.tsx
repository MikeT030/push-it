import { useState } from "react";
import { X } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useKettlebellFlag } from "@/hooks/useKettlebellFlag";
import KettlebellIcon from "@/components/kettlebell/KettlebellIcon";
import figure8 from "@/assets/kb-1-figure-8.png.asset.json";
import deadlifts from "@/assets/kb-2-deadlifts.png.asset.json";
import swings from "@/assets/kb-3-swings.png.asset.json";
import russianTwists from "@/assets/kb-4-russian-twists.png.asset.json";
import rows from "@/assets/kb-5-rows.png.asset.json";
import gobletSquats from "@/assets/kb-6-goblet-squats.png.asset.json";

const BODY_TEXT = "#999999";

const exercises = [
  { name: "Figure 8", muscles: "Core, coordination", image: figure8.url },
  { name: "Deadlifts", muscles: "Hips, hamstrings, lower back", image: deadlifts.url },
  { name: "Russian Kettlebell Swings", muscles: "Hips, glutes, shoulders", image: swings.url },
  { name: "Russian Twists", muscles: "Core, obliques", image: russianTwists.url },
  { name: "Kettlebell Rows", muscles: "Back, biceps", image: rows.url },
  { name: "Goblet Squats", muscles: "Legs, glutes", image: gobletSquats.url },
];

interface KettlebellExercisesPanelProps {
  trigger: React.ReactNode;
}

/** Exercise guide sharing the Push the Right Way sheet, visibility and header language. */
const KettlebellExercisesPanel = ({ trigger }: KettlebellExercisesPanelProps) => {
  const [open, setOpen] = useState(false);
  const { access } = useKettlebellFlag();

  if (access === "none") return null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>

      <SheetContent
        side="bottom"
        hideCloseButton
        className="h-[100dvh] w-full max-w-none rounded-none border-none p-0 overflow-y-auto"
        style={{
          backgroundColor: "var(--panel-base, #101214)",
          backgroundImage:
            "var(--panel-image, url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.14 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\"), radial-gradient(ellipse at top left, #0C2544 0%, #101214 90%))",
        }}
      >
        <div className="safe-top px-6 pt-6 pb-12 max-w-lg mx-auto">
          <div className="flex items-start justify-between mb-6 mt-5">
            <div className="flex items-start gap-3">
              <KettlebellIcon className="w-7 h-7 text-white mt-1 shrink-0" />
              <SheetTitle className="text-3xl text-foreground tracking-tight">
                <span className="block font-black">Kettlebell</span>
                <span className="block font-thin">exercises</span>
              </SheetTitle>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="w-10 h-10 rounded-full flex items-center justify-center border border-[#3B404F] hover:bg-white/5 transition-colors shrink-0"
              aria-label="Close"
            >
              <X className="w-5 h-5 text-foreground" />
            </button>
          </div>

          <SheetDescription className="text-sm leading-relaxed mb-6" style={{ color: BODY_TEXT }}>
            One round = all 6 exercises, 40s work / 20s rest each. Warm up first, e.g. with Around the Body.
          </SheetDescription>

          <div className="space-y-4">
            {exercises.map((exercise, index) => (
              <section
                key={exercise.name}
                className="bg-card/40 rounded-2xl border border-[#3B404F] p-5 animate-slide-up"
              >
                <h2 className="text-lg text-foreground font-semibold">{exercise.name}</h2>
                <p className="text-sm mb-2" style={{ color: BODY_TEXT }}>{exercise.muscles}</p>
                <img
                  src={exercise.image}
                  alt={`${exercise.name}: start and end positions`}
                  className="w-full h-auto"
                  loading={index < 2 ? "eager" : "lazy"}
                />
              </section>
            ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default KettlebellExercisesPanel;
