import { flushSync } from "react-dom";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useColorTheme } from "@/contexts/ColorThemeContext";
import { COLOR_THEME_LABEL } from "@/lib/colorTheme";
import { finishTeaserTheme, shouldShowWhatsNew, type TeaserTheme } from "@/lib/whatsNew";
import WhatsNewOverlay from "./whatsnew/WhatsNewOverlay";

/**
 * Admin demo of the "What's new" teaser. "Seen" and the picked theme live in memory only:
 * nothing is saved, and the theme is shown on this device until reload or reset.
 */
const DemoWhatsNew = () => {
  const { colorTheme, setDemoOverride } = useColorTheme();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [picked, setPicked] = useState<TeaserTheme | null>(null);

  const pickTheme = (theme: TeaserTheme) => {
    const apply = () => { setPicked(theme); setDemoOverride(theme); };
    // Native visual snapshots crossfade the whole app, scoped only to this demo action.
    const doc = document as Document & { startViewTransition?: (update: () => void) => { finished: Promise<void> } };
    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches || colorTheme === theme) {
      apply();
      return;
    }
    document.documentElement.dataset.demoThemeFade = "true";
    const transition = doc.startViewTransition(() => flushSync(apply));
    void transition.finished.catch(() => {}).finally(() => { delete document.documentElement.dataset.demoThemeFade; });
  };

  const reset = () => {
    setSeen(false);
    setPicked(null);
    setDemoOverride(null);
  };

  return (
    <div className="bg-card/40 rounded-2xl border border-[#3B404F] p-4" data-testid="demo-whatsnew">
      <p className="text-sm text-muted-foreground">
        Opens the two-step feature teaser over this screen, the way a user would see it. Demo only — nothing is saved.
      </p>
      <div className="flex flex-wrap gap-3 mt-4">
        <Button type="button" onClick={() => setOpen(true)}>Open feature teaser</Button>
        <Button type="button" variant="outline" size="sm" onClick={reset} className="h-10">Reset seen state</Button>
      </div>
      <p className="text-sm text-muted-foreground mt-4" data-testid="demo-whatsnew-status">
        Seen: <span className="font-bold text-foreground">{seen ? "yes" : "no"}</span>
        {" · "}Theme picked: <span className="font-bold text-foreground">{picked ? COLOR_THEME_LABEL[picked] : "none"}</span>
      </p>
      <p className="text-xs text-muted-foreground mt-1" data-testid="demo-whatsnew-rule">
        Launch rule (first open from Jan 1, 2027, if not seen): would show right now —{" "}
        <span className="font-bold text-foreground">{shouldShowWhatsNew(new Date(), seen) ? "yes" : "no"}</span>. Not switched on for users.
      </p>

      <WhatsNewOverlay
        open={open}
        onClose={() => setOpen(false)}
        onFinish={() => { setPicked(finishTeaserTheme(picked, colorTheme)); setSeen(true); setOpen(false); }}
        activeTheme={colorTheme}
        onPickTheme={pickTheme}
      />
    </div>
  );
};

export default DemoWhatsNew;
