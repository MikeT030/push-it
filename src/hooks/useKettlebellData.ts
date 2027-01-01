import { useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCalendarYear } from "@/hooks/useCalendarYear";
import { dayKey, DEFAULT_WORKOUTS_PER_WEEK, type DemoEntries, type KbLevel, type KbStyle, type LastWorkout } from "@/lib/kettlebell";

export interface KbSettings { level: KbLevel; style: KbStyle; workouts: number }
interface KbData { entries: DemoEntries; settings: KbSettings }

const DEFAULT_SETTINGS: KbSettings = { level: "beginner", style: "circuit", workouts: DEFAULT_WORKOUTS_PER_WEEK };
const WRITE_DEBOUNCE_MS = 500;

// Module-level so a tap is still saved when the page is left right after it.
const pending = new Map<string, { minutes: number; timer: ReturnType<typeof setTimeout> | null; onPersisted: () => void }>();

const persist = async (userId: string, date: string, onError: () => void) => {
  const key = `${userId}|${date}`;
  const p = pending.get(key);
  if (!p) return;
  if (p.timer) clearTimeout(p.timer);
  pending.delete(key);
  const { error } = p.minutes === 0
    ? await supabase.from("kettlebell_entries").delete().eq("user_id", userId).eq("date", date)
    : await supabase.from("kettlebell_entries").upsert({ user_id: userId, date, minutes: p.minutes }, { onConflict: "user_id,date" });
  if (error) {
    toast.error("Kettlebell minutes could not be saved");
    onError();
  } else {
    p.onPersisted();
  }
};

/** A user's kettlebell minutes (this calendar year) and settings. Loads and writes only when `enabled`. */
export const useKettlebellData = (enabled: boolean) => {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const queryClient = useQueryClient();
  const year = useCalendarYear();
  const queryKey = ["kettlebell-data", userId, year];
  const today = dayKey(new Date());
  const lastWorkoutQuery = useQuery({
    queryKey: ["kettlebell-data", userId, "last-workout", today],
    enabled: enabled && !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<LastWorkout | null> => {
      const { data, error } = await supabase.from("kettlebell_entries")
        .select("date, minutes").eq("user_id", userId!).lt("date", today).gt("minutes", 0)
        .order("date", { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data, isLoading, isError } = useQuery({
    queryKey,
    enabled: enabled && !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<KbData> => {
      const [profileRes, entriesRes] = await Promise.all([
        supabase.from("profiles").select("kb_level, kb_style, kb_workouts_per_week").eq("id", userId!).maybeSingle(),
        // A few days before Jan 1 so the first calendar week of the year is complete.
        supabase.from("kettlebell_entries").select("date, minutes").eq("user_id", userId!).gte("date", `${year - 1}-12-25`),
      ]);
      if (profileRes.error) throw profileRes.error;
      if (entriesRes.error) throw entriesRes.error;
      const entries: DemoEntries = {};
      (entriesRes.data ?? []).forEach((e) => { entries[e.date] = e.minutes; });
      const p = profileRes.data;
      return {
        entries,
        settings: p
          ? { level: p.kb_level as KbLevel, style: p.kb_style as KbStyle, workouts: p.kb_workouts_per_week }
          : DEFAULT_SETTINGS,
      };
    },
  });

  const refresh = useCallback(() => queryClient.invalidateQueries({ queryKey: ["kettlebell-data", userId] }), [queryClient, userId]);

  useEffect(() => {
    if (!userId) return;
    const flush = () => {
      Array.from(pending.keys()).filter((k) => k.startsWith(`${userId}|`))
        .forEach((k) => persist(userId, k.slice(userId.length + 1), refresh));
    };
    document.addEventListener("visibilitychange", flush);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("pagehide", flush);
    };
  }, [userId, refresh]);

  const setMinutes = useCallback((date: string, minutes: number) => {
    if (!userId || !enabled) return;
    const safe = Math.max(0, Math.min(1440, Math.floor(minutes) || 0));
    queryClient.setQueryData<KbData>(queryKey, (prev) => {
      const base = prev ?? { entries: {}, settings: DEFAULT_SETTINGS };
      const entries = { ...base.entries };
      if (safe === 0) delete entries[date]; else entries[date] = safe;
      return { ...base, entries };
    });
    const key = `${userId}|${date}`;
    const existing = pending.get(key);
    if (existing?.timer) clearTimeout(existing.timer);
    pending.set(key, { minutes: safe, onPersisted: () => { queryClient.invalidateQueries({ queryKey: ["group-kettlebell"] }); }, timer: setTimeout(() => persist(userId, date, refresh), WRITE_DEBOUNCE_MS) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, enabled, queryClient, year, refresh]);

  const updateSettings = useCallback(async (patch: Partial<KbSettings>) => {
    if (!userId || !enabled) return;
    queryClient.setQueryData<KbData>(queryKey, (prev) => {
      const base = prev ?? { entries: {}, settings: DEFAULT_SETTINGS };
      return { ...base, settings: { ...base.settings, ...patch } };
    });
    const row: { kb_level?: string; kb_style?: string; kb_workouts_per_week?: number } = {};
    if (patch.level) row.kb_level = patch.level;
    if (patch.style) row.kb_style = patch.style;
    if (patch.workouts) row.kb_workouts_per_week = patch.workouts;
    const { error } = await supabase.from("profiles").update(row).eq("id", userId);
    if (error) {
      toast.error("Kettlebell settings could not be saved");
      refresh();
    } else {
      queryClient.invalidateQueries({ queryKey: ["group-profiles"] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, enabled, queryClient, year, refresh]);

  return {
    entries: data?.entries ?? {},
    settings: data?.settings ?? DEFAULT_SETTINGS,
    lastWorkout: lastWorkoutQuery.data ?? null,
    isLoading: enabled && (isLoading || lastWorkoutQuery.isLoading),
    isError: isError || lastWorkoutQuery.isError,
    setMinutes,
    updateSettings,
  };
};
