import { format } from "date-fns";
import { useGroupEntries, useGroupProfiles, useGroupKettlebell } from "@/hooks/useGroupData";
import { useKettlebellFlag } from "@/hooks/useKettlebellFlag";
import { challengeToday } from "@/lib/challengeYear";
import { activityLabel, avatarOverflow, activeMembersToday } from "@/lib/pageLayout";
import { getAvatarById } from "@/data/avatars";
export default function GroupActivity({ kettlebell = false }: { kettlebell?: boolean }) {
  const {access} = useKettlebellFlag();
  const p = useGroupProfiles(), e = useGroupEntries(), k = useGroupKettlebell(kettlebell && access === "full");
  const entries = kettlebell ? k.data : e.data;
  if (p.isPending || (kettlebell ? k.isPending : e.isPending) || p.isError || e.isError || (kettlebell && k.isError)) return null;
  const profiles = p.data ?? [], date = format(challengeToday(), "yyyy-MM-dd");
  const active = activeMembersToday(profiles,entries ?? [],date);
  return <div data-testid="group-activity" className="space-y-2 py-[10px]">
    <div className="flex items-center justify-between gap-3"><div className="flex -space-x-2">{active.slice(0,5).map(p => {const avatar=getAvatarById(p.avatar_url); return <span key={p.id} className="h-8 w-8 rounded-full bg-[var(--surface-chip)] border border-background flex items-center justify-center overflow-hidden">{avatar ? <img src={avatar.src} alt={p.display_name ?? "Member"} className="h-full w-full object-cover" /> : <span className="text-xs">{p.display_name?.slice(0,1)}</span>}</span>;})}{active.length>5 && <span className="h-8 w-8 rounded-full bg-[var(--surface-chip)] text-xs flex items-center justify-center">{avatarOverflow(active.length,5)}</span>}</div><p className="text-xs text-muted-foreground">{activityLabel(active.length,profiles.length,kettlebell)}</p></div>
    <div className="h-1 rounded-full bg-[var(--surface-track)]"><div className="h-full rounded-full bg-primary" style={{width:`${profiles.length ? active.length/profiles.length*100 : 0}%`}} /></div>
  </div>;
}
