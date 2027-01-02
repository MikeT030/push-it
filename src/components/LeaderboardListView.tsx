import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Flame } from "lucide-react";
import defaultAvatarList from "@/assets/default-avatar-list.svg";
import kettleBellAsset from "@/assets/kettle_bell_2.svg.asset.json";
import type { UserProgress } from "@/components/LeaderboardPodium";
import { getAvatarById } from "@/data/avatars";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import PlayerCard from "@/components/PlayerCard";
import { useAuth } from "@/contexts/AuthContext";

const LeaderboardListView = ({ users }: {users: UserProgress[];}) => {
  const [selectedUser, setSelectedUser] = useState<UserProgress | null>(null);
  const { user: authUser } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="bg-card/40 rounded-t-2xl overflow-hidden animate-slide-up">
      {users.map((user, index) => {
        const avatar = getAvatarById(user.avatar_url ?? null);
        return (
          <div
            key={user.user_id}
            className={`flex items-center gap-4 p-4 cursor-pointer hover:bg-white/5 transition-colors ${index < users.length - 1 ? "border-b border-[#3A404F]" : ""}`}
            onClick={() => setSelectedUser(user)}>

            <span className="text-sm font-bold text-muted-foreground w-5 text-center">
              {index + 1}
            </span>
            <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0" style={{ background: "linear-gradient(135deg, #BEE7FD, #ECF5FF)" }}>
              {avatar ?
              <img src={avatar.src} alt={user.display_name || "User"} className="w-full h-full object-cover" /> :

              <img src={defaultAvatarList} alt="User" className="w-5 h-5 object-contain" />
              }
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {user.display_name || `Member ${index + 1}`}
                {user.has_kettlebell && <img src={kettleBellAsset.url} alt="Kettlebell" className="inline-block ml-1 w-3 h-3 brightness-0 invert" />}
              </p>
              {!user.hide_pushup_stats && <><p className="text-xs text-foreground flex items-center gap-0.5"><Flame className="w-3 h-3 text-[#FF2C2C]" fill="#FF2C2C" /> <span className="font-bold">{user.streak ?? 0}d</span> streak</p>
              <p className="text-xs text-foreground flex items-center gap-0.5"><span className="text-xs font-bold text-primary">Ø</span> <span className="font-bold">{Math.round(user.avg_pushups ?? 0)}</span> Avg. PU</p>
              </>}
            </div>

            <div className="flex items-center gap-1 rounded-full px-1.5 py-[2px] border border-white/60">
              <span className="text-[10px] font-bold text-white">{user.goal_badge ?? `${Math.round(user.yearly_goal / 1000)}K`}</span>
            </div>

            <div className="rounded-full px-2.5 py-1 text-right">
              <span className="text-sm font-bold text-foreground">{user.total_pushups.toLocaleString()}{user.unit && ` ${user.unit}`}</span>
              {user.split_line && <p className="text-[9px] text-muted-foreground whitespace-nowrap">{user.split_line}</p>}
              {user.workouts_line && <p className="text-[9px] text-muted-foreground">{user.workouts_line}</p>}
            </div>
          </div>);

      })}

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

export default LeaderboardListView;
