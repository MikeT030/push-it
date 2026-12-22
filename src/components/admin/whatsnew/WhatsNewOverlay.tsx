import { useEffect, useRef, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { COLOR_THEME_LABEL, type ColorTheme } from "@/lib/colorTheme";
import { moveStep, teaserSwipe, TEASER_THEMES, WHATS_NEW_STEPS, type TeaserTheme } from "@/lib/whatsNew";
import { KettlebellPreview, ThemePreview, usePrefersReducedMotion } from "./TeaserPreviews";
import { panelSurface } from "./panelSurface";

const STEPS = [
  {
    title: "New: Kettlebell training",
    text: "Log your kettlebell workouts next to your push-ups. Every minute counts toward your total: 1 min = 10 PU.",
    button: "Next",
  },
  {
    title: "Choose your look",
    text: "Keep the original, go deeper with Midnight, or switch to the light Frost mode. You can change it anytime in your profile.",
    button: "Let's go",
  },
];

const THEME_HINT: Record<TeaserTheme, string> = { classic: "The original look", midnight: "Deeper and crisper", frost: "Light and fresh" };
const roundBtn = "w-10 h-10 rounded-full flex items-center justify-center border border-[#3B404F] hover:bg-white/5 transition-colors";

/**
 * The "What's new" teaser: two steps in the Insights panel's sheet. It keeps no state of its own beyond the step;
 * what "seen" and the theme choice mean is up to the caller (the admin demo keeps both in memory).
 */
const WhatsNewOverlay = ({ open, onClose, onFinish, activeTheme, onPickTheme }: {
  open: boolean;
  /** Close button, swipe-down or Escape: ends the teaser without marking it seen. */
  onClose: () => void;
  /** "Let's go" on the last step. */
  onFinish: () => void;
  activeTheme: ColorTheme;
  onPickTheme: (theme: TeaserTheme) => void;
}) => {
  const [step, setStep] = useState(0);
  const [pickedTheme, setPickedTheme] = useState<TeaserTheme | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (open) { setStep(0); setPickedTheme(null); }
  }, [open]);

  const s = STEPS[step];
  const last = step === WHATS_NEW_STEPS - 1;

  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <SheetContent
        side="bottom"
        hideCloseButton
        data-testid="whatsnew-overlay"
        className="h-[100dvh] w-full max-w-none rounded-none border-none p-0 overflow-y-auto"
        style={panelSurface}
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
        onTouchEnd={(e) => {
          const t = touch.current;
          touch.current = null;
          if (!t) return;
          const action = teaserSwipe(e.changedTouches[0].clientX - t.x, e.changedTouches[0].clientY - t.y);
          if (action) setStep((cur) => moveStep(cur, action));
        }}
      >
        <div className="safe-top px-6 pt-6 pb-6 max-w-lg mx-auto h-full flex flex-col">
          <div className="flex items-center justify-between mb-4 mt-5">
            {step > 0 ? (
              <button onClick={() => setStep((cur) => moveStep(cur, "back"))} className={roundBtn} aria-label="Back">
                <ArrowLeft className="w-5 h-5 text-foreground" />
              </button>
            ) : <span className="w-10 h-10" />}
            <button onClick={onClose} className={roundBtn} aria-label="Close">
              <X className="w-5 h-5 text-foreground" />
            </button>
          </div>

          <SheetTitle className="text-[1.75rem] leading-tight font-black text-foreground tracking-tight text-left">{s.title}</SheetTitle>
          <SheetDescription className="text-sm text-muted-foreground mt-2 text-left">{s.text}</SheetDescription>

          <div className="flex flex-1 min-h-[150px] my-4">
            {step === 0 ? <KettlebellPreview reducedMotion={reducedMotion} /> : <ThemePreview reducedMotion={reducedMotion} pickedTheme={pickedTheme} />}
          </div>

          {last && (
            <div role="group" aria-label="Color theme" className="grid grid-cols-3 gap-2 mb-4">
              {TEASER_THEMES.map((t) => {
                const selected = activeTheme === t;
                return (
                  <button
                    key={t} type="button" aria-label={COLOR_THEME_LABEL[t]} aria-pressed={selected} onClick={() => { setPickedTheme(t); onPickTheme(t); }}
                    className={`min-w-0 rounded-xl border p-1.5 text-center transition-colors ${selected ? "border-[#0ABAB5] bg-[#0ABAB5]/10" : "border-[#3B404F]"}`}
                  >
                    <span
                      data-color-theme={t} aria-hidden="true"
                      className="theme-scope block w-full h-14 rounded-lg border p-2 mb-2"
                      style={{ borderColor: "var(--surface-border)" }}
                    >
                      <span className="flex h-full items-end gap-1.5 rounded border p-1" style={{ background: "var(--glass-card-bg)", borderColor: "var(--glass-card-border)" }}>
                        <span className="w-1/3 h-2/3 rounded-sm" style={{ background: "#0ABAB5" }} />
                        <span className="w-1/3 h-full rounded-sm" style={{ background: "#7036FF" }} />
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-sm ${selected ? "text-[#0ABAB5]" : "text-foreground"}`}>{COLOR_THEME_LABEL[t]}</span>
                      <span className="block text-[9px] leading-4 whitespace-nowrap text-muted-foreground">{THEME_HINT[t]}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-center gap-2 mb-4" role="img" aria-label={`Step ${step + 1} of ${WHATS_NEW_STEPS}`}>
            {STEPS.map((_, i) => (
              <span key={i} className={`h-2 rounded-full transition-all duration-300 ${i === step ? "w-5 bg-[#0ABAB5]" : "w-2 bg-[#3B404F]"}`} />
            ))}
          </div>

          <button
            type="button"
            onClick={() => (last ? onFinish() : setStep((cur) => moveStep(cur, "next")))}
            className="w-full h-12 shrink-0 rounded-xl bg-[#0ABAB5] text-white font-semibold active:scale-[0.99] transition-transform"
          >
            {s.button}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default WhatsNewOverlay;
