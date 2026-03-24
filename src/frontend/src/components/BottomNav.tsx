import { Calendar, Home, Image, Megaphone, User } from "lucide-react";
import type { Tab } from "../App";

interface Props {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  unreadCount: number;
}

const tabs: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "schedule", label: "Schedule", icon: Calendar },
  { id: "gallery", label: "Gallery", icon: Image },
  { id: "announcements", label: "Alerts", icon: Megaphone },
  { id: "profile", label: "Profile", icon: User },
];

export default function BottomNav({
  activeTab,
  onTabChange,
  unreadCount,
}: Props) {
  return (
    <nav
      className="flex items-center justify-around border-t border-border/60 bottom-safe"
      style={{
        background: "oklch(0.10 0.018 290 / 0.97)",
        backdropFilter: "blur(16px)",
        minHeight: "68px",
      }}
    >
      {tabs.map(({ id, label, icon: Icon }) => {
        const isActive = activeTab === id;
        const showBadge = id === "announcements" && unreadCount > 0;
        return (
          <button
            type="button"
            key={id}
            onClick={() => onTabChange(id)}
            className="flex flex-col items-center gap-0.5 py-2 px-3 transition-all duration-200 relative"
          >
            <div className="relative">
              <Icon
                className="w-5 h-5 transition-colors duration-200"
                style={{ color: isActive ? "#8B5CFF" : "#7D7F8A" }}
                strokeWidth={isActive ? 2.5 : 1.8}
              />
              {showBadge && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-primary text-primary-foreground text-[8px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? "9" : unreadCount}
                </span>
              )}
            </div>
            <span
              className="text-[10px] font-medium transition-colors duration-200"
              style={{ color: isActive ? "#8B5CFF" : "#7D7F8A" }}
            >
              {label}
            </span>
            {isActive && (
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
