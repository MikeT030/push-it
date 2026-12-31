import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { ChevronDown, Trophy } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { usePastChallenges, useYearEndResults } from "@/hooks/usePastChallenges";
import { useGroupEntries } from "@/hooks/useGroupData";
import { useAuth } from "@/contexts/AuthContext";
import { useCalendarYear } from "@/hooks/useCalendarYear";
import PastYearGroupCard from "@/components/PastYearGroupCard";
import { challengeDays, computeInsights, defaultOpenChallengeId, goalPercent } from "@/lib/insights";
import {
  BestRow,
  ConsistencyCard,
  GroupWinsCard,
  InsightRows,
  InsightSection,
  PersonalBestsCard,
  PushDaysCard,
} from "@/components/insights/InsightCards";
import { groupPastChallenges, visiblePastChallenges, type PastChallenge, type YearEndResult } from "@/lib/pastChallenges";

const formatDate = (date: string) => format(parseISO(date), "MMM d, yyyy");

const GoalCard = ({ challenge }: { challenge: PastChallenge }) => {
  const percent = goalPercent(challenge.total_at_completion, challenge.goal);
  const days = challengeDays(challenge.period_start, challenge.period_end);

  return (
    <InsightSection
      tight
      icon={<Trophy className="w-4 h-4 text-primary" />}
      title="Goal reached"
      aside={
        <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs text-primary whitespace-nowrap">
          <span className="font-bold">{percent}%</span> of goal
        </span>
      }
    >
      <InsightRows>
        <BestRow
          value={challenge.total_at_completion.toLocaleString()}
          unit="PU"
          sub={`Total · Goal ${challenge.goal.toLocaleString()} PU`}
        />
        <BestRow value={formatDate(challenge.completed_at)} sub="Completed" />
        <BestRow
          value={days.toLocaleString()}
          unit={days === 1 ? "day" : "days"}
          sub={`${format(parseISO(challenge.period_start), "MMM d")} – ${formatDate(challenge.period_end)}`}
        />
      </InsightRows>
    </InsightSection>
  );
};

/** Mounted only while open, so a challenge's group data loads on demand. */
const ChallengeInsights = ({ challenge }: { challenge: PastChallenge }) => {
  const { user } = useAuth();
  const { data: entries, isLoading, isError } = useGroupEntries(challenge.challenge_year);
  const insights = useMemo(
    () =>
      computeInsights(entries ?? [], user?.id, {
        start: challenge.period_start,
        end: challenge.period_end,
      }),
    [entries, user?.id, challenge.period_start, challenge.period_end],
  );

  if (isLoading) {
    return <p className="py-6 text-center text-xs text-muted-foreground">Loading insights…</p>;
  }
  if (isError) {
    return <p className="py-6 text-center text-xs text-muted-foreground">These insights could not be loaded.</p>;
  }
  if (!insights?.hasData) {
    return <p className="py-6 text-center text-xs text-muted-foreground">No push-ups were logged in this period.</p>;
  }

  return (
    <div className="space-y-4">
      <PersonalBestsCard insights={insights} />
      <ConsistencyCard insights={insights} />
      <GroupWinsCard insights={insights} />
      <PushDaysCard insights={insights} description="Average push-ups by weekday during this challenge." />
    </div>
  );
};

const ChallengeBlock = ({ challenge, newest }: { challenge: PastChallenge; newest: boolean }) => {
  const [open, setOpen] = useState(newest);
  const regionId = `challenge-insights-${challenge.id}`;

  return (
    <div className="space-y-4" data-testid="past-challenge">
      <GoalCard challenge={challenge} />
      {newest ? (
        <h4 className="px-1 text-left text-xs text-muted-foreground">Insights for this challenge</h4>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={regionId}
          className="flex w-full items-center justify-between rounded-2xl border border-[#3B404F] bg-card/40 px-5 py-3 text-sm text-foreground transition-colors hover:bg-card/60"
        >
          {open ? "Hide insights" : "Show insights"}
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      )}
      {open && (
        <div id={regionId} className="space-y-4">
          {!newest && (
            <h4 className="px-1 text-left text-xs text-muted-foreground">Insights for this challenge</h4>
          )}
          <ChallengeInsights challenge={challenge} />
        </div>
      )}
    </div>
  );
};

const YearEndCard = ({ result }: { result: YearEndResult }) => {
  const percent = result.goal ? Math.round((result.final_total / result.goal) * 100) : null;
  const status = result.goal === null ? "Goal unavailable" : result.goal_reached ? "Goal reached" : "Goal not reached";
  return (
    <article className="w-full rounded-2xl p-4 border border-border bg-card/40">
      <div className="flex items-baseline justify-between gap-3 mb-3">
        <h4 className="text-lg text-foreground">Year-end result</h4>
        <span className={`text-xs whitespace-nowrap ${result.goal_reached ? "text-primary" : "text-muted-foreground"}`}>{status}</span>
      </div>
      <div className="space-y-2">
        <Stat label="Final total" value={<><strong>{result.final_total.toLocaleString()}</strong> PU</>} />
        <Stat label="Yearly goal" value={result.goal ? <><strong>{result.goal.toLocaleString()}</strong> PU</> : <strong>–</strong>} />
        <Stat label="Of goal" value={percent === null ? <strong>–</strong> : <><strong>{percent}%</strong></>} />
        <div className="border-b border-border" />
        <Stat label="Average push-ups" value={<><strong>{result.average_pushups.toLocaleString()}</strong> PU</>} />
        <Stat
          label="Most PU on a day"
          value={result.best_day_date ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="font-bold cursor-help">{result.best_day_count.toLocaleString()} PU</span>
              </TooltipTrigger>
              <TooltipContent>{formatDate(result.best_day_date)}</TooltipContent>
            </Tooltip>
          ) : <strong>–</strong>}
        />
        <Stat label="Days logged" value={<><strong>{result.days_logged}</strong>d</>} />
        <Stat label="Best streak" value={<><strong>{result.best_streak}</strong>d</>} />
      </div>
    </article>
  );
};

const Stat = ({ label, value }: { label: React.ReactNode; value: React.ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 text-sm">
    <span className="text-xs text-muted-foreground">{label}</span>
    <span className="text-foreground text-right">{value}</span>
  </div>
);

const PastChallengesContent = () => {
  const currentYear = useCalendarYear();
  const { data = [], isLoading: l1, isError: e1 } = usePastChallenges();
  const { data: ends = [], isLoading: l2, isError: e2 } = useYearEndResults();
  const isLoading = l1 || l2;
  const isError = e1 || e2;
  const years = groupPastChallenges(visiblePastChallenges(data), ends);

  if (isLoading) {
    return <p className="py-12 text-center text-sm text-muted-foreground">Loading your milestones…</p>;
  }

  if (isError) {
    return <p className="py-12 text-center text-sm text-muted-foreground">Your milestones could not be loaded.</p>;
  }

  if (years.length === 0) {
    return <p className="py-12 text-center text-sm text-muted-foreground">Your reached goals will appear here.</p>;
  }

  const newestId = defaultOpenChallengeId(years);

  return (
    <div className="space-y-8">
      {years.map(({ year, challenges, yearEnd }) => (
        <section key={year} aria-labelledby={`challenge-year-${year}`}>
          <h3 id={`challenge-year-${year}`} className="text-2xl text-foreground mb-3 text-left">
            <span className="font-bold">{year}</span>
          </h3>
          <div className="space-y-6">
            {yearEnd && <YearEndCard result={yearEnd} />}
            {year < currentYear && <PastYearGroupCard year={year} />}
            {challenges.map((challenge) => (
              <ChallengeBlock key={challenge.id} challenge={challenge} newest={challenge.id === newestId} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default PastChallengesContent;