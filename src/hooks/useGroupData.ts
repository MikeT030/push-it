import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useViewerCohort } from "@/hooks/useViewerCohort";

import { type KbLevel } from "@/lib/kettlebell";
import { type KettlebellEntry } from "@/lib/wePush";
import { useCalendarYear } from "@/hooks/useCalendarYear";
import { goalForYear, yearEndIso, yearStartIso } from "@/lib/challengeYear";

const STALE_MS = 60_000;

export interface GroupEntry {
  date: string;
  user_id: string;
  count: number;
}

export interface GroupProfile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  yearly_goal: number;
  is_test?: boolean;
  kb_level?: KbLevel;
  kb_workouts_per_week?: number;
}

export interface GroupUserProgress {
  user_id: string;
  display_name: string | null;
  total_pushups: number;
  yearly_goal: number;
  progress_percent: number;
  days_logged: number;
  is_test?: boolean;
}

/**
 * All push-up entries for one year (the current one by default), filtered to the viewer's cohort
 * (demo vs. real). Demo accounts must never affect real leaderboards / charts.
 */
export const useGroupEntries = (yearOverride?: number) => {
  const { isTest, isLoading: cohortLoading } = useViewerCohort();
  const currentYear = useCalendarYear();
  // Past Challenges passes the challenge's own year; everything else omits it.
  const year = yearOverride ?? currentYear;
  return useQuery({
    queryKey: ["group-entries", year, isTest],
    enabled: !cohortLoading,
    staleTime: STALE_MS,
    queryFn: async (): Promise<GroupEntry[]> => {
      // No FK from push_up_entries to profiles, so fetch cohort ids first.
      const { data: profs, error: profErr } = await supabase
        .from("profiles")
        .select("id")
        .eq("is_test", isTest);
      if (profErr) throw profErr;
      const ids = (profs ?? []).map((p: any) => p.id);
      if (ids.length === 0) return [];
      // Page through results: the API caps a single response at 1000 rows,
      // which was silently dropping the most recent entries.
      const PAGE = 1000;
      const all: GroupEntry[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase
          .from("push_up_entries")
          .select("date, user_id, count")
          .in("user_id", ids)
          .gte("date", yearStartIso(year))
          .lte("date", yearEndIso(year))
          .order("date", { ascending: true })
          .range(from, from + PAGE - 1);
        if (error) throw error;
        all.push(...((data ?? []) as GroupEntry[]));
        if (!data || data.length < PAGE) break;
      }
      return all;
    },
  });
};

/**
 * Profiles filtered to the viewer's cohort.
 */
export const useGroupProfiles = () => {
  const { isTest, isLoading: cohortLoading } = useViewerCohort();
  const year = useCalendarYear();
  return useQuery({
    queryKey: ["group-profiles", isTest, year],
    enabled: !cohortLoading,
    staleTime: STALE_MS,
    queryFn: async (): Promise<GroupProfile[]> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, avatar_url, yearly_goal, goal_set_year, is_test, kb_level, kb_workouts_per_week")
        .eq("is_test", isTest);
      if (error) throw error;
      return (data ?? []).map((p: any) => ({
        id: p.id,
        display_name: p.display_name ?? null,
        avatar_url: p.avatar_url ?? null,
        yearly_goal: goalForYear(Number(p.yearly_goal) || 29930, p.goal_set_year, year),
        is_test: !!p.is_test,
        kb_level: p.kb_level as KbLevel,
        kb_workouts_per_week: p.kb_workouts_per_week,
      }));
    },
  });
};

/**
 * Per-user aggregates, filtered to the viewer's cohort.
 */
export const useGroupUserProgress = () => {
  const { isTest, isLoading: cohortLoading } = useViewerCohort();
  const year = useCalendarYear();
  return useQuery({
    queryKey: ["group-user-progress", isTest, year],
    enabled: !cohortLoading,
    staleTime: STALE_MS,
    queryFn: async (): Promise<GroupUserProgress[]> => {
      const { data, error } = await supabase
        .from("user_progress")
        .select("*")
        .eq("is_test", isTest)
        .order("total_pushups", { ascending: false });
      if (error) throw error;
      return (data ?? []) as GroupUserProgress[];
    },
  });
};

/** Cohort-filtered, server-aggregated daily minutes; only enabled with full rollout access. */
export const useGroupKettlebell = (enabled: boolean) => {
  const { isTest, isLoading: cohortLoading } = useViewerCohort();
  const year = useCalendarYear();
  return useQuery({
    queryKey: ["group-kettlebell", year, isTest],
    enabled: enabled && !cohortLoading,
    staleTime: STALE_MS,
    queryFn: async (): Promise<KettlebellEntry[]> => {
      const { data: profiles, error: profileError } = await supabase.from("profiles").select("id").eq("is_test", isTest);
      if (profileError) throw profileError;
      const ids = (profiles ?? []).map(p => p.id);
      if (!ids.length) return [];
      const all: KettlebellEntry[] = [];
      // Continue until empty, not until a short page: server caps may be below 1000.
      for (let from = 0; ; ) {
        const { data, error } = await supabase.from("group_kettlebell_daily").select("user_id,date,minutes")
          .in("user_id", ids).gte("date", yearStartIso(year)).lte("date", yearEndIso(year))
          .order("date").order("user_id").range(from, from + 999);
        if (error) throw error;
        if (!data?.length) break;
        all.push(...data as KettlebellEntry[]);
        from += data.length;
      }
      return all;
    },
  });
};
