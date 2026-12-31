import { challengeDays } from "@/lib/insights";

export type PastYearStanding = {
  user_id: string;
  display_name: string | null;
  total_pushups: number;
  final_rank: number;
};

/** SQL has already aggregated every participant's entries for this year. */
export const summarizePastYearGroup = (standings: PastYearStanding[], year: number) => {
  const total = standings.reduce((sum, row) => sum + Number(row.total_pushups), 0);
  const days = challengeDays(`${year}-01-01`, `${year}-12-31`);
  return { total, days, average: Math.round(total / days) };
};