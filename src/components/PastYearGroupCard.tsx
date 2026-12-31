import { Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePastYearGroup } from "@/hooks/usePastYearGroup";
import { summarizePastYearGroup } from "@/lib/pastYearGroup";
import { BestRow, InsightRows, InsightSection } from "@/components/insights/InsightCards";

const PastYearGroupCard = ({ year }: { year: number }) => {
  const { user } = useAuth();
  const { data: standings = [], isLoading, isError, refetch } = usePastYearGroup(year);
  const summary = summarizePastYearGroup(standings, year);

  return (
    <InsightSection icon={<Users className="w-4 h-4 text-primary" />} title="Group and result">
      <p className="text-xs text-muted-foreground mb-4">Jan 1 – Dec 31, {year} · Push-ups only</p>
      {isLoading ? (
        <p role="status" className="text-sm text-muted-foreground">Loading group results…</p>
      ) : isError ? (
        <div className="text-sm text-muted-foreground">
          <p>Group results could not be loaded.</p>
          <button type="button" onClick={() => refetch()} className="mt-2 text-primary">Try again</button>
        </div>
      ) : (
        <>
          <InsightRows>
            <BestRow value={summary.total.toLocaleString()} unit="PU" sub="Total group push-ups" />
            <BestRow value={summary.average.toLocaleString()} unit="PU / day" sub={`Group daily average · all ${summary.days} days`} />
          </InsightRows>
          <h4 className="mt-6 mb-3 text-sm text-foreground">Final {year} leaderboard</h4>
          {standings.length === 0 ? (
            <p className="text-xs text-muted-foreground">No group push-ups were logged this year.</p>
          ) : (
            <ol aria-label={`Final ${year} leaderboard`} className="divide-y divide-border">
              {standings.map((row) => (
                <li key={row.user_id} className="flex items-center gap-3 py-3 text-sm">
                  <span className="w-7 shrink-0 text-muted-foreground font-bold">{row.final_rank}</span>
                  <span className={`min-w-0 flex-1 break-words ${row.user_id === user?.id ? "text-primary" : "text-foreground"}`}>
                    {row.display_name || "Unnamed participant"}{row.user_id === user?.id && <span className="text-xs text-muted-foreground"> (you)</span>}
                  </span>
                  <span className="shrink-0 text-foreground"><strong>{Number(row.total_pushups).toLocaleString()}</strong> <span className="text-xs text-muted-foreground">PU</span></span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </InsightSection>
  );
};

export default PastYearGroupCard;