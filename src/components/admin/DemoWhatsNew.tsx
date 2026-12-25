import { useState } from "react";
import { Button } from "@/components/ui/button";
import { crossfadeTheme, useColorTheme, usePersonalTheme } from "@/contexts/ColorThemeContext";
import { COLOR_THEME_LABEL } from "@/lib/colorTheme";
import { saveTeaserTheme, shouldShowWhatsNew, type TeaserTheme } from "@/lib/whatsNew";
import WhatsNewOverlay from "./whatsnew/WhatsNewOverlay";

/** Admin-only teaser: seen stays local; completing a theme choice saves the admin’s preference. */
const DemoWhatsNew = () => {
  const { colorTheme, setDemoOverride } = useColorTheme();
  const { saveTheme, saving } = usePersonalTheme();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [picked, setPicked] = useState<TeaserTheme | null>(null);

  const pickTheme = (theme: TeaserTheme) => {
    const apply = () => { setPicked(theme); setDemoOverride(theme); };
    if (colorTheme === theme) apply();
    else crossfadeTheme(apply);
  };

  const reset = () => {
    setSeen(false);
    setPicked(null);
    setDemoOverride(null);
  };

  return (
    <div className="bg-card/40 rounded-2xl border border-[#3B404F] p-4" data-testid="demo-whatsnew">
      <p className="text-sm text-muted-foreground">
        Opens the two-step feature teaser over this screen, the way a user would see it. Demo only — theme choices save to your account; seen state stays in this demo.
      </p>
      <div className="flex flex-wrap gap-3 mt-4">
        <Button type="button" onClick={() => { setPicked(null); setDemoOverride(null); setOpen(true); }}>Open feature teaser</Button>
        <Button type="button" variant="outline" size="sm" onClick={reset} className="h-10">Reset seen state</Button>
      </div>
      <p className="text-sm text-muted-foreground mt-4" data-testid="demo-whatsnew-status">
        Seen: <span className="font-bold text-foreground">{seen ? "yes" : "no"}</span>
        {" · "}Theme picked: <span className="font-bold text-foreground">{picked ? COLOR_THEME_LABEL[picked] : "none"}</span>
      </p>
      <p className="text-xs text-muted-foreground mt-1" data-testid="demo-whatsnew-rule">
        Launch rule (first open from Dec 25, 2026, if not seen): would show right now —{" "}
        <span className="font-bold text-foreground">{shouldShowWhatsNew(new Date(), seen) ? "yes" : "no"}</span>. Switched on for all accounts; this demo has separate seen state.
      </p>

      <WhatsNewOverlay
        open={open}
        onClose={() => { setOpen(false); setDemoOverride(null); setPicked(null); }}
        onFinish={async () => {
          if (saving) return;
          try {
            await saveTeaserTheme(picked, saveTheme);
            setDemoOverride(null); setSeen(true); setOpen(false);
          } catch { /* Shared save hook displays the error; keep the overlay open. */ }
        }}
        saving={saving}
        activeTheme={colorTheme}
        onPickTheme={pickTheme}
      />
    </div>
  );
};

export default DemoWhatsNew;
