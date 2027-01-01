import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Lightbulb, Menu } from "lucide-react";

import defaultAvatarWhite from "@/assets/default-avatar-white.svg";
import controllerIcon from "@/assets/controller.svg";
import InsightsCard from "@/components/InsightsCard";
import PushTheRightWayPanel from "@/components/PushTheRightWayPanel";
import KettlebellExercisesPanel from "@/components/kettlebell/KettlebellExercisesPanel";
import { useUserAvatar } from "@/hooks/useUserAvatar";
import type { GroupEntry } from "@/hooks/useGroupData";

interface HeaderActionMenuProps {
  userId: string | null;
  allEntries: GroupEntry[];
  onOpenGames?: () => void;
}

const HeaderActionMenu = ({ userId, allEntries, onOpenGames }: HeaderActionMenuProps) => {
  const navigate = useNavigate();
  const { avatar } = useUserAvatar();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();

  return (
    <div data-testid="header-action-menu" className="rounded-full bg-card/40 border border-[#3B404F] p-1 flex items-center">
      <div
        id={menuId}
        data-testid="header-menu-actions"
        aria-hidden={!menuOpen}
        className={`flex w-max items-center gap-2 overflow-hidden transition-all duration-300 motion-reduce:transition-none ${
          menuOpen
            ? `visible mr-2 ${onOpenGames ? "max-w-52" : "max-w-40"} translate-x-0 opacity-100`
            : "invisible pointer-events-none mr-0 max-w-0 translate-x-4 opacity-0"
        }`}
      >
        <KettlebellExercisesPanel />
        <PushTheRightWayPanel
          trigger={
            <button
              className="header-action-circle w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity"
              aria-label="Open Push the Right Way"
            >
              <BookOpen className="w-5 h-5 text-white" />
            </button>
          }
        />
        <InsightsCard
          userId={userId}
          allEntries={allEntries}
          colorVariant="sky"
          trigger={
            <button
              className="header-action-circle w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity"
              aria-label="Get your insights"
            >
              <Lightbulb className="w-5 h-5 text-white" />
            </button>
          }
        />
        {onOpenGames && (
          <button
            type="button"
            onClick={onOpenGames}
            className="header-action-circle w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity"
            aria-label="Open mini game"
          >
            <img src={controllerIcon} alt="" className="icon-on-surface w-5 h-5" />
          </button>
        )}
      </div>

      <button
        onClick={() => navigate("/profile")}
        className="w-11 h-11 mr-2 shrink-0 rounded-full overflow-hidden flex items-center justify-center hover:opacity-80 transition-opacity"
        style={{
          background: avatar ? "linear-gradient(135deg, #BEE7FD, #ECF5FF)" : "transparent",
          border: avatar ? "none" : "1px solid white",
        }}
        aria-label="Profile"
      >
        {avatar ? (
          <img src={avatar.src} alt={avatar.name} className="w-full h-full object-cover" />
        ) : (
          <img src={defaultAvatarWhite} alt="User" className="icon-on-surface w-4 h-4 object-contain" />
        )}
      </button>

      <button
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        className="header-action-circle w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity"
        aria-label="Menu"
        aria-expanded={menuOpen}
        aria-controls={menuId}
        title="Menu"
      >
        <Menu className="w-5 h-5 text-white" />
      </button>
    </div>
  );
};

export default HeaderActionMenu;
