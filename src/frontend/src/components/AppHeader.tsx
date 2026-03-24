import { Bell } from "lucide-react";
import type { UserProfile } from "../backend";

interface Props {
  profile: UserProfile;
  unreadCount: number;
  onBellClick: () => void;
}

export default function AppHeader({
  profile,
  unreadCount,
  onBellClick,
}: Props) {
  const initials = profile.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header
      className="flex items-center justify-between px-4 py-3 border-b border-border/50"
      style={{
        background: "oklch(0.10 0.018 290 / 0.95)",
        backdropFilter: "blur(12px)",
      }}
    >
      <div className="w-9 h-9" />
      <div className="flex flex-col items-center">
        <span className="font-display font-bold text-lg leading-none">
          R<span className="text-primary">&</span>B
        </span>
        <span className="text-[10px] text-muted-foreground tracking-widest uppercase">
          Learn. Dance. Repeat.
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBellClick}
          className="relative w-9 h-9 flex items-center justify-center rounded-full glass-card"
        >
          <Bell className="w-4 h-4 text-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
        <div className="w-9 h-9 rounded-full purple-gradient flex items-center justify-center text-white font-bold text-sm shadow-purple-glow">
          {initials}
        </div>
      </div>
    </header>
  );
}
