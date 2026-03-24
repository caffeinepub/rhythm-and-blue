import { Toaster } from "@/components/ui/sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { type UserProfile, Variant_admin_student } from "./backend";
import AppHeader from "./components/AppHeader";
import BottomNav from "./components/BottomNav";
import { useActor } from "./hooks/useActor";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import AnnouncementsPage from "./pages/AnnouncementsPage";
import AuthPage from "./pages/AuthPage";
import GalleryPage from "./pages/GalleryPage";
import HomePage from "./pages/HomePage";
import ProfilePage from "./pages/ProfilePage";
import ProfileSetupPage from "./pages/ProfileSetupPage";
import SchedulePage from "./pages/SchedulePage";

export type Tab = "home" | "schedule" | "gallery" | "announcements" | "profile";

export default function App() {
  const { identity, isInitializing } = useInternetIdentity();
  const { actor, isFetching: actorLoading } = useActor();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("home");

  const profileQuery = useQuery({
    queryKey: ["profile", identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor || !identity) return null;
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !!identity,
  });

  const isAdminQuery = useQuery({
    queryKey: ["isAdmin", identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor || !identity) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !!identity,
  });

  const unreadQuery = useQuery({
    queryKey: ["unread", identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor || !identity) return BigInt(0);
      return actor.getUnreadAnnouncementCount();
    },
    enabled: !!actor && !!identity,
    refetchInterval: 30000,
  });

  const saveProfileMutation = useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("Not connected");
      await actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });

  const isLoading =
    isInitializing ||
    actorLoading ||
    profileQuery.isLoading ||
    isAdminQuery.isLoading;
  const isAuthenticated = !!identity && !identity.getPrincipal().isAnonymous();
  const profile = profileQuery.data;
  const isAdmin = isAdminQuery.data ?? false;
  const unreadCount = Number(unreadQuery.data ?? BigInt(0));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full page-bg">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full purple-gradient flex items-center justify-center shadow-purple-glow">
            <span className="font-display font-bold text-xl text-white">
              R&B
            </span>
          </div>
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <p className="text-muted-foreground text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <AuthPage />
        <Toaster />
      </>
    );
  }

  if (!profile) {
    return (
      <>
        <ProfileSetupPage
          isAdmin={isAdmin}
          onSave={(p) => saveProfileMutation.mutateAsync(p)}
          saving={saveProfileMutation.isPending}
        />
        <Toaster />
      </>
    );
  }

  const renderPage = () => {
    switch (activeTab) {
      case "home":
        return (
          <HomePage
            profile={profile}
            isAdmin={isAdmin}
            onTabChange={setActiveTab}
          />
        );
      case "schedule":
        return <SchedulePage isAdmin={isAdmin} />;
      case "gallery":
        return <GalleryPage isAdmin={isAdmin} />;
      case "announcements":
        return <AnnouncementsPage isAdmin={isAdmin} />;
      case "profile":
        return (
          <ProfilePage
            profile={profile}
            isAdmin={isAdmin}
            onProfileUpdate={(p) => saveProfileMutation.mutateAsync(p)}
          />
        );
      default:
        return (
          <HomePage
            profile={profile}
            isAdmin={isAdmin}
            onTabChange={setActiveTab}
          />
        );
    }
  };

  return (
    <div className="flex flex-col h-full max-w-[430px] mx-auto relative">
      <Toaster />
      <AppHeader
        profile={profile}
        unreadCount={unreadCount}
        onBellClick={() => setActiveTab("announcements")}
      />
      <main className="flex-1 overflow-y-auto overflow-x-hidden page-bg">
        <div key={activeTab} className="slide-up min-h-full">
          {renderPage()}
        </div>
      </main>
      <BottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        unreadCount={unreadCount}
      />
    </div>
  );
}
