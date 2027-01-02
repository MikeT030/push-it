/** Preview-only controls must never invoke a supplied persistence callback. */
export const readOnlyAction = () => undefined;

/** Today is a date-only view, not a cumulative leaderboard period. */
export const todayMembers = <T extends { id: string }>(profiles: T[], entries: { user_id: string; date: string; count: number }[], date: string) =>
  profiles.map(profile => ({ profile, total: entries.filter(e => e.user_id === profile.id && e.date === date).reduce((sum, e) => sum + e.count, 0) }))
    .sort((a, b) => b.total - a.total || a.profile.id.localeCompare(b.profile.id));
