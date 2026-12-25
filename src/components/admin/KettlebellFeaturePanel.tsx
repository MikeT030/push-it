import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { KB_FLAG_QUERY_KEY, useKettlebellFlag } from "@/hooks/useKettlebellFlag";
import {
  KB_FLAG_STATES, KB_STATE_LABEL, fromBerlinInput, statusLine, toBerlinInput, type KbFlag, type KbFlagState,
} from "@/lib/kettlebellFlag";

/** Admin control for the kettlebell rollout: manual state plus the scheduled teaser / live times. */
const KettlebellFeaturePanel = () => {
  const { flag, now, isLoading, isError, previewAsRegular, setPreviewAsRegular } = useKettlebellFlag();
  const queryClient = useQueryClient();

  const save = async (patch: Partial<KbFlag>) => {
    const { data, error } = await supabase
      .from("feature_flags").update(patch).eq("key", "kettlebell")
      .select("manual_state, teaser_from, live_from").maybeSingle();
    if (error || !data) {
      toast.error("Kettlebell setting could not be saved");
      queryClient.invalidateQueries({ queryKey: KB_FLAG_QUERY_KEY });
      return;
    }
    queryClient.setQueryData(KB_FLAG_QUERY_KEY, data as KbFlag);
    toast.success("Kettlebell setting saved");
  };

  const dateField = (label: string, field: "teaser_from" | "live_from") => (
    <div>
      <label htmlFor={`kb-${field}`} className="text-[11px] text-muted-foreground">{label} (Europe/Berlin)</label>
      <div className="flex gap-2 mt-1">
        <input
          id={`kb-${field}`} type="datetime-local" value={toBerlinInput(flag?.[field] ?? null)}
          onChange={(e) => { const iso = fromBerlinInput(e.target.value); if (iso) save({ [field]: iso }); }}
          className="flex-1 min-w-0 h-10 rounded-lg border border-[#3B404F] bg-transparent px-3 text-sm text-foreground [color-scheme:dark]"
        />
        <Button variant="outline" className="h-10 border-[#3B404F] bg-transparent" disabled={!flag?.[field]}
          aria-label={`Clear ${label}`} onClick={() => save({ [field]: null })}>
          Clear
        </Button>
      </div>
    </div>
  );

  return (
    <div className="bg-card/40 rounded-2xl mt-6 animate-slide-up p-[10px] border border-[#3B404F] space-y-3" data-testid="kettlebell-feature-panel">
      <h2 className="text-lg text-foreground font-semibold">Kettlebell feature</h2>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : isError || !flag ? (
        <p className="text-sm text-muted-foreground">The kettlebell setting could not be loaded.</p>
      ) : (
        <>
          <div>
            <label htmlFor="kb-manual-state" className="text-[11px] text-muted-foreground">Manual state</label>
            <Select value={flag.manual_state} onValueChange={(v) => save({ manual_state: v as KbFlagState })}>
              <SelectTrigger id="kb-manual-state" className="mt-1 h-10 rounded-lg border-[#3B404F] bg-transparent"><SelectValue /></SelectTrigger>
              <SelectContent>
                {KB_FLAG_STATES.map((s) => <SelectItem key={s} value={s}>{KB_STATE_LABEL[s]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {dateField("Teaser from", "teaser_from")}
          {dateField("Live from", "live_from")}
          <p className="text-sm text-muted-foreground" data-testid="kettlebell-status">{statusLine(flag, now)}</p>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="kb-preview-regular" className="text-sm text-foreground">Preview as regular user</label>
            <Switch id="kb-preview-regular" checked={previewAsRegular} onCheckedChange={setPreviewAsRegular} />
          </div>
          <p className="text-xs text-muted-foreground">Preview the Kettlebell tab without admin access. Only your view changes; resets on reload.</p>
        </>
      )}
    </div>
  );
};

export default KettlebellFeaturePanel;
