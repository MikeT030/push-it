import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

const snapshots = ["you-pushups", "you-kettlebell", "we-combined", "we-pushups", "we-kettlebell"] as const;

/** Private, immutable images: never mount live workout controls in the saved references. */
export default function FrozenProductionPages() {
  const { isAdmin, loading } = useIsAdmin();
  const [youMode, setYouMode] = useState("pushups");
  const [weMode, setWeMode] = useState("combined");
  const query = useQuery({
    queryKey: ["frozen-production-pages", "2027-01-02"],
    enabled: isAdmin,
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const paths = snapshots.map(name => `2027-01-02-clean/${name}.png`);
      const { data, error } = await supabase.storage.from("admin-design-snapshots").createSignedUrls(paths, 3600);
      if (error) throw error;
      if (!data || data.some(item => item.error || !item.signedUrl)) throw new Error("Could not load saved references");
      return Object.fromEntries(data.map((item, index) => [snapshots[index], item.signedUrl]));
    },
  });
  if (loading || (isAdmin && query.isPending)) return <p role="status">Loading saved references…</p>;
  if (!isAdmin) return null;
  if (query.isError) return <div role="alert"><p>Could not load saved references.</p><Button variant="outline" onClick={() => query.refetch()}>Try again</Button></div>;

  const page = (kind: "you" | "we", mode: string, setMode: (mode: string) => void) => <div className="space-y-3">
    <div role="group" aria-label={`${kind === "you" ? "You Push" : "We Push"} saved disciplines`} className="flex justify-start gap-2 flex-wrap">
      {(kind === "you" ? ["pushups", "kettlebell"] : ["pushups", "combined", "kettlebell"]).map(value => <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)} className={`rounded-full border px-3 py-2 text-xs ${mode === value ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"}`}>
        {value === "pushups" ? "Push-ups" : value === "combined" ? "Combined" : "Kettlebell"}
      </button>)}
    </div>
    <img src={query.data[`${kind}-${mode}`]} alt={`Saved ${kind === "you" ? "You Push" : "We Push"} ${mode === "pushups" ? "Push-ups" : mode === "combined" ? "Combined" : "Kettlebell"} production page, 2 January 2027`} className="block w-full max-w-[393px] mx-auto h-auto rounded-2xl" />
  </div>;
  return <div data-testid="frozen-production-pages" className="min-w-0">
    <p className="text-xs text-muted-foreground py-3">Frozen on 2 January 2027 · mobile visual references · saved theme and values · no live controls</p>
    <Tabs defaultValue="you">
      <TabsList className="w-full"><TabsTrigger value="you" className="flex-1">You Push saved</TabsTrigger><TabsTrigger value="we" className="flex-1">We Push saved</TabsTrigger></TabsList>
      <TabsContent value="you">{page("you", youMode, setYouMode)}</TabsContent>
      <TabsContent value="we">{page("we", weMode, setWeMode)}</TabsContent>
    </Tabs>
  </div>;
}