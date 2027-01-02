import { useState } from "react";
import { TrendingUp, Flame } from "lucide-react";
import defaultAvatar from "@/assets/default-avatar.svg";
import defaultAvatarList from "@/assets/default-avatar-list.svg";
import { useNavigate } from "react-router-dom";
import { getAvatarById } from "@/data/avatars";
import { useAuth } from "@/contexts/AuthContext";
import {
  Dialog,
  DialogContent } from
"@/components/ui/dialog";
import PlayerCard from "@/components/PlayerCard";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";

export interface UserProgress {
  user_id: string;
  display_name: string | null;
  total_pushups: number;
  yearly_goal: number;
  progress_percent: number;
  days_logged: number;
  avatar_url?: string | null;
  streak?: number;
  avg_pushups?: number;
  unit?: "PU" | "min";
  workouts_line?: string;
  hide_pushup_stats?: boolean;
  player_progress?: UserProgress;
  split_line?: string;
  has_kettlebell?: boolean;
  goal_badge?: string;
  average_label?: string;
}

interface LeaderboardPodiumProps {
  users: UserProgress[];
  compact?: boolean;
}

const rankColors = [
"bg-gradient-to-b from-yellow-500 to-yellow-700",
"bg-gradient-to-b from-gray-300 to-gray-500",
"bg-gradient-to-b from-amber-600 to-amber-800"];

const rankTextColors = [
"text-yellow-500",
"text-gray-300",
"text-amber-600"];

const rankBadgeColors = [
"bg-yellow-600 text-black",
"bg-gray-400 text-black",
"bg-amber-700 text-white"];


const PodiumAvatar = ({ user, rank, onClick, compact = false }: {user: UserProgress;rank: number;onClick: () => void;compact?: boolean;}) => {
  const avatar = getAvatarById(user.avatar_url ?? null);
  const sizes = [
  "w-20 h-20",
  "w-16 h-16",
  "w-14 h-14"];


  return (
    <div className="flex flex-col items-center gap-1.5 relative cursor-pointer" onClick={onClick}>
      {/* Rank badge */}
      <div className={`hidden absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold z-10 ${rankBadgeColors[rank]}`}>
        {rank + 1}
      </div>
      
      {/* Avatar */}
      <div className={`${sizes[rank]} rounded-full overflow-hidden border-2 ${rank === 0 ? "border-yellow-500" : rank === 1 ? "border-gray-400" : "border-amber-700"} flex items-center justify-center`} style={{ background: "linear-gradient(135deg, #BEE7FD, #ECF5FF)" }}>
        {avatar ?
        <img src={avatar.src} alt={user.display_name || "User"} className="w-full h-full object-cover" /> :
        <img src={defaultAvatar} alt="Default avatar" className="w-3/4 h-3/4 object-contain" />
        }
      </div>

      {/* Name + Streak */}
      <p className="text-xs text-foreground truncate max-w-[96px] text-center font-bold flex items-center justify-center gap-1">
        <span className="truncate">{user.display_name || `Member`}</span>
        {user.has_kettlebell && <img src={kettleBellAsset.url} alt="Kettlebell" className="w-3 h-3 shrink-0 brightness-0 invert" />}
      </p>
      {!compact && !user.hide_pushup_stats && <><p className="font-medium text-foreground text-xs flex items-center gap-0.5 justify-center">
        <Flame className="w-3 h-3 text-[#FF2C2C]" fill="#FF2C2C" /> <span className="font-bold">{user.streak ?? 0}d</span> streak
      </p>
      <p className="font-medium text-foreground flex items-center gap-0.5 justify-center text-xs whitespace-nowrap">
        <span className="text-sm font-bold text-primary">Ø</span> <span className="font-bold">{Math.round(user.avg_pushups ?? 0)}</span> {user.average_label ?? "Avg. PU"}
      </p>

      </>}
      {/* Goal + Score badges (matched widths) */}
      <div className="inline-flex flex-col items-stretch gap-1">
        {!compact && <div className={`flex items-center justify-center gap-1 rounded-full px-2.5 py-[2px] border ${rank === 0 ? "border-yellow-500" : rank === 1 ? "border-gray-300" : "border-amber-600"}`}>
          <span className={`text-[10px] font-bold ${rankTextColors[rank]}`}>{user.goal_badge ?? `${Math.round(user.yearly_goal / 1000)}K`}</span>
        </div>}

        <div className="flex items-center justify-center gap-1 rounded-full px-2.5 py-0.5 pt-[4px] border border-[#575F78]">
          <span className="text-sm font-bold text-foreground">{user.total_pushups.toLocaleString()}{user.unit && ` ${user.unit}`}</span>
        </div>
        {user.workouts_line && <p className="text-[9px] text-muted-foreground text-center pt-0.5">{user.workouts_line}</p>}
        {user.split_line && <p className="text-[9px] text-muted-foreground text-center whitespace-nowrap pt-0.5">{user.split_line}</p>}
      </div>

    </div>);
};

const LeaderboardPodium = ({ users, compact = false }: LeaderboardPodiumProps) => {
  const top3 = users.slice(0, 3);
  const rest = compact ? [] : users.slice(3);
  const [selectedUser, setSelectedUser] = useState<UserProgress | null>(null);
  const { user: authUser } = useAuth();
  const navigate = useNavigate();

  const podiumHeights = ["h-20", "h-28", "h-14"];

  return (
    <div className="animate-slide-up">
      {/* Podium Section */}
      {top3.length >= 1 &&
      <div className="mb-3">
          <div className="flex items-end justify-center gap-4 mb-2 pt-[10px]">
            {top3.length >= 2 && <PodiumAvatar compact={compact} user={top3[1]} rank={1} onClick={() => setSelectedUser(top3[1])} />}
            <PodiumAvatar compact={compact} user={top3[0]} rank={0} onClick={() => setSelectedUser(top3[0])} />
            {top3.length >= 3 && <PodiumAvatar compact={compact} user={top3[2]} rank={2} onClick={() => setSelectedUser(top3[2])} />}
          </div>

          <div className="flex items-end justify-center gap-1 mx-auto max-w-[280px] pt-[8px]">
            {top3.length >= 2 &&
          <div className={`flex-1 ${podiumHeights[0]} rounded-t-lg bg-gradient-to-b from-gray-300 to-gray-600 flex items-center justify-center opacity-80`}>
                <span className="text-2xl font-black text-gray-900/50">2</span>
              </div>
          }
            <div className={`flex-1 ${podiumHeights[1]} rounded-t-lg bg-gradient-to-b from-yellow-400 to-yellow-700 flex items-center justify-center opacity-80`}>
              <span className="text-3xl font-black text-yellow-950/50">1</span>
            </div>
            {top3.length >= 3 &&
          <div className={`flex-1 ${podiumHeights[2]} rounded-t-lg bg-gradient-to-b from-amber-500 to-amber-800 flex items-center justify-center opacity-80`}>
                <span className="text-xl font-black text-amber-950/50">3</span>
              </div>
          }
          </div>
        </div>
      }

      {/* Remaining users list */}
      {rest.length > 0 &&
      <div className="bg-card/40 rounded-t-2xl overflow-hidden">
          {rest.map((user, index) => {
          const avatar = getAvatarById(user.avatar_url ?? null);
          return (
            <div
              key={user.user_id}
              className={`flex items-center gap-4 p-4 cursor-pointer hover:bg-white/5 transition-colors ${index < rest.length - 1 ? "border-b border-[#3A404F]" : ""}`}
              onClick={() => setSelectedUser(user)}>

                <span className="text-sm font-bold text-muted-foreground w-5 text-center">
                  {index + 4}
                </span>

                <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0" style={{ background: "linear-gradient(135deg, #BEE7FD, #ECF5FF)" }}>
                  {avatar ?
                <img src={avatar.src} alt={user.display_name || "User"} className="w-full h-full object-cover" /> :
                <img src={defaultAvatarList} alt="Default avatar" className="w-3/4 h-3/4 object-contain" />
                }
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate flex items-center gap-1">
                    <span className="truncate">{user.display_name || `Member ${index + 4}`}</span>
                    {user.has_kettlebell && <img src={kettleBellAsset.url} alt="Kettlebell" className="w-3 h-3 shrink-0 brightness-0 invert" />}
                  </p>
                  {!compact && !user.hide_pushup_stats && <><p className="text-xs text-foreground flex items-center gap-0.5"><Flame className="w-3 h-3 text-[#FF2C2C]" fill="#FF2C2C" /> <span className="font-bold">{user.streak ?? 0}d</span> streak</p>
                  <p className="text-xs text-foreground flex items-center gap-0.5"><span className="text-xs font-bold text-primary">Ø</span> <span className="font-bold">{Math.round(user.avg_pushups ?? 0)}</span> {user.average_label ?? "Avg. PU"}</p>
                  </>}
                </div>

              <div className="flex items-center gap-1 rounded-full px-1.5 py-[2px] border border-white/60">
                <span className="text-[10px] font-bold text-white">{user.goal_badge ?? `${Math.round(user.yearly_goal / 1000)}K`}</span>
              </div>

                <div className="rounded-full px-2.5 py-1 text-right">
                  <span className="text-sm font-bold text-foreground">{user.total_pushups.toLocaleString()}{user.unit && ` ${user.unit}`}</span>
                  {user.workouts_line && <p className="text-[9px] text-muted-foreground">{user.workouts_line}</p>}
                  {user.split_line && <p className="text-[9px] text-muted-foreground whitespace-nowrap">{user.split_line}</p>}
                </div>
              </div>);
        })}
        </div>
      }

      {/* Player Card Dialog */}
      <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent className="max-w-sm p-6 bg-transparent border-none shadow-none" hideCloseButton>
          {selectedUser &&
          <PlayerCard
            displayName={selectedUser.display_name || "Unknown"}
            avatar={getAvatarById(selectedUser.avatar_url ?? null)}
            totalPushUps={(selectedUser.player_progress ?? selectedUser).total_pushups}
            yearlyGoal={(selectedUser.player_progress ?? selectedUser).yearly_goal}
            currentStreak={(selectedUser.player_progress ?? selectedUser).streak ?? 0}
            weeklyAverage={Math.round((selectedUser.player_progress ?? selectedUser).avg_pushups ?? 0)}
            yearProgress={(selectedUser.player_progress ?? selectedUser).progress_percent}
            daysWithEntries={(selectedUser.player_progress ?? selectedUser).days_logged}
            onAvatarClick={
            authUser?.id === selectedUser.user_id ?
            () => {
              setSelectedUser(null);
              navigate("/profile?openAvatar=true");
            } :
            undefined
            } />

          }
        </DialogContent>
      </Dialog>
    </div>);
};

export default LeaderboardPodium;