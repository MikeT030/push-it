import { useMemo, useState } from "react";
import { format, subDays } from "date-fns";
import { Lightbulb, X } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import type { ReactNode } from "react";

import type { GroupEntry } from "@/hooks/useGroupData";
import { computeInsights } from "@/lib/insights";
import { GroupWinsCard, PersonalBestsCard, PushDaysCard, insightsPanelSurface } from "@/components/insights/InsightCards";

type InsightsColorVariant =
  | "teal"
  | "purple"
  | "magenta"
  | "amber"
  | "crimson"
  | "emerald"
  | "sky";

interface InsightsCardProps {
  userId?: string | null;
  allEntries?: GroupEntry[];
  colorVariant?: InsightsColorVariant;
  demo?: boolean;
  trigger?: ReactNode;
}

function generateDemoEntries(): GroupEntry[] {
  const entries: GroupEntry[] = [];
  const today = new Date();
  const rivals = ["demo-rival-1", "demo-rival-2", "demo-rival-3"];
  for (let i = 209; i >= 0; i--) {
    const d = subDays(today, i);
    const dateStr = format(d, "yyyy-MM-dd");
    const dow = d.getDay();
    const base = [70, 110, 80, 130, 90, 60, 40][dow];
    const wobble = ((i * 9301 + 49297) % 233) - 116;
    let count = Math.max(0, base + Math.round(wobble * 0.4));
    if (i === 12) count = 412;
    if (i === 47) count = 360;
    if (i === 88) count = 300;
    if (dow === 1 && i % 14 === 0) count += 60;
    if (count > 0) {
      entries.push({ user_id: "demo-user", date: dateStr, count });
    }
    rivals.forEach((uid, idx) => {
      const rBase = [50, 70, 60, 80, 55, 45, 35][dow] - idx * 8;
      const rWobble = ((i * (idx + 3) * 1117) % 161) - 80;
      const rCount = Math.max(0, rBase + Math.round(rWobble * 0.5));
      if (rCount > 0) {
        entries.push({ user_id: uid, date: dateStr, count: rCount });
      }
    });
  }
  return entries;
}

const VARIANT_COLORS: Record<InsightsColorVariant, string> = {
  teal: "#0ABAB5",
  purple: "#7036FF",
  magenta: "#C029DE",
  amber: "#F5A623",
  crimson: "#FF2C55",
  emerald: "#22C55E",
  sky: "#38BDF8",
};

const InsightsCard = ({ userId, allEntries, colorVariant = "teal", demo, trigger }: InsightsCardProps) => {
  const [open, setOpen] = useState(false);
  const accent = VARIANT_COLORS[colorVariant];
  const resolvedUserId = demo ? "demo-user" : userId;
  const resolvedEntries = demo ? generateDemoEntries() : (allEntries ?? []);

  

  const insights = useMemo(
    () => computeInsights(resolvedEntries, resolvedUserId),
    [resolvedEntries, resolvedUserId],
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {trigger && <SheetTrigger asChild>{trigger}</SheetTrigger>}


      <SheetContent
        side="bottom"
        hideCloseButton
        className="h-[100dvh] w-full max-w-none rounded-none border-none p-0 overflow-y-auto"
        style={insightsPanelSurface}
      >
        <div className="safe-top page-container pt-6 pb-[calc(3rem_+_env(safe-area-inset-bottom,0px))] max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-6 mt-5">
            <h2 className="text-3xl font-black text-foreground tracking-tight flex items-center gap-2">
              <Lightbulb className="w-6 h-6 text-white" />
              Insights
            </h2>
            <button
              onClick={() => setOpen(false)}
              className="w-10 h-10 rounded-full flex items-center justify-center border border-[#3B404F] hover:bg-white/5 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5 text-foreground" />
            </button>
          </div>

          {!insights?.hasData ? (
            <div className="bg-card/40 border border-[#3B404F] rounded-2xl p-4 text-center mt-5">
              <p className="text-muted-foreground">
                Log some push-ups to unlock your insights.
              </p>
            </div>
          ) : (
            <div className="space-y-4 mt-5">
              <PersonalBestsCard insights={insights} />
              <GroupWinsCard insights={insights} />
              <PushDaysCard insights={insights} />
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default InsightsCard;
