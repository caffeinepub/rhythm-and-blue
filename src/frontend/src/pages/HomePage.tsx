import { Skeleton } from "@/components/ui/skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  ChevronRight,
  Clock,
  DollarSign,
  Megaphone,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import type { Tab } from "../App";
import type { DanceClass, UserProfile } from "../backend";
import { AttendanceStatus } from "../backend";
import { useActor } from "../hooks/useActor";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

interface Props {
  profile: UserProfile;
  isAdmin: boolean;
  onTabChange: (tab: Tab) => void;
}

function DonutChart({
  value,
  max,
  label,
  sublabel,
}: { value: number; max: number; label: string; sublabel: string }) {
  const pct = max > 0 ? value / max : 0;
  const r = 30;
  const circ = 2 * Math.PI * r;
  const dash = pct * circ;
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-20 h-20">
        <svg
          width="80"
          height="80"
          viewBox="0 0 80 80"
          aria-label="Progress chart"
          role="img"
        >
          <title>Progress chart</title>
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke="oklch(0.22 0.025 290)"
            strokeWidth="8"
          />
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke="oklch(0.55 0.22 290)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circ - dash}`}
            className="donut-ring transition-all duration-700"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-bold text-sm text-foreground">
          {max > 0 ? `${Math.round(pct * 100)}%` : "—"}
        </span>
      </div>
      <span className="text-xs font-semibold text-foreground">{label}</span>
      <span className="text-[10px] text-muted-foreground">{sublabel}</span>
    </div>
  );
}

export default function HomePage({ profile, isAdmin, onTabChange }: Props) {
  const { actor } = useActor();
  const { identity } = useInternetIdentity();
  const queryClient = useQueryClient();
  const principal = identity?.getPrincipal();

  const classesQuery = useQuery({
    queryKey: ["upcomingClasses"],
    queryFn: () => actor!.getUpcomingClasses(),
    enabled: !!actor,
  });

  const attendanceQuery = useQuery({
    queryKey: ["myAttendance", principal?.toString()],
    queryFn: () => actor!.getAttendanceByStudent(principal!),
    enabled: !!actor && !!principal,
  });

  const feesQuery = useQuery({
    queryKey: ["myFees", principal?.toString()],
    queryFn: () => actor!.getFeeRecordsByStudent(principal!),
    enabled: !!actor && !!principal,
  });

  const announcementsQuery = useQuery({
    queryKey: ["announcements"],
    queryFn: () => actor!.getAllAnnouncements(),
    enabled: !!actor,
  });

  const checkInMutation = useMutation({
    mutationFn: async (classId: bigint) => {
      if (!actor || !principal) throw new Error("Not connected");
      await actor.markAttendance(
        classId,
        principal,
        AttendanceStatus.present,
        BigInt(Date.now()),
      );
    },
    onSuccess: () => {
      toast.success("Checked in!");
      queryClient.invalidateQueries({ queryKey: ["myAttendance"] });
    },
    onError: () => toast.error("Check-in failed"),
  });

  const classes = classesQuery.data ?? [];
  const attendance = attendanceQuery.data ?? [];
  const fees = feesQuery.data ?? [];
  const announcements = (announcementsQuery.data ?? []).slice(0, 3);

  const checkedInIds = new Set(
    attendance
      .filter((a) => a.status === AttendanceStatus.present)
      .map((a) => a.classId.toString()),
  );
  const attendanceRate =
    classes.length > 0
      ? attendance.filter((a) => a.status === AttendanceStatus.present).length /
        classes.length
      : 0;
  const latestFee = fees.sort((a, b) => b.month.localeCompare(a.month))[0];

  const firstName = profile.name.split(" ")[0];

  const formatDate = (ts: bigint) => {
    const d = new Date(Number(ts));
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getDanceStyleColor = (style: string) => {
    const colors: Record<string, string> = {
      "Hip Hop": "oklch(0.65 0.18 290)",
      Contemporary: "oklch(0.65 0.18 200)",
      Ballet: "oklch(0.65 0.18 350)",
      Salsa: "oklch(0.65 0.18 50)",
    };
    return colors[style] ?? "oklch(0.55 0.22 290)";
  };

  return (
    <div className="pb-4 px-4 pt-4 space-y-5">
      {/* Greeting */}
      <div className="fade-in">
        <h2 className="font-display font-bold text-2xl text-foreground">
          Hi, {firstName}! 👋
        </h2>
        <p className="text-muted-foreground text-sm mt-0.5">
          {isAdmin ? "Manage your studio" : "Ready to dance today?"}
        </p>
      </div>

      {/* Quick Stats Bar */}
      <div className="grid grid-cols-3 gap-2">
        <div className="glass-card rounded-xl p-3 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
            Classes
          </p>
          <p className="font-bold text-lg text-foreground mt-0.5">
            {classes.length}
          </p>
        </div>
        <div className="glass-card rounded-xl p-3 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
            Attendance
          </p>
          <p className="font-bold text-lg text-foreground mt-0.5">
            {Math.round(attendanceRate * 100)}%
          </p>
        </div>
        <div className="glass-card rounded-xl p-3 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
            Fees
          </p>
          <p
            className="font-bold text-sm mt-0.5"
            style={{
              color:
                latestFee?.status === "paid"
                  ? "oklch(0.7 0.17 145)"
                  : latestFee
                    ? "oklch(0.7 0.18 50)"
                    : "oklch(0.6 0 0)",
            }}
          >
            {latestFee?.status === "paid"
              ? "Paid"
              : latestFee
                ? "Pending"
                : "N/A"}
          </p>
        </div>
      </div>

      {/* Upcoming Classes */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-base text-foreground">
            Upcoming Classes
          </h3>
          <button
            type="button"
            onClick={() => onTabChange("schedule")}
            className="flex items-center gap-1 text-primary text-xs"
          >
            View all <ChevronRight className="w-3 h-3" />
          </button>
        </div>
        {classesQuery.isLoading ? (
          <Skeleton className="h-36 rounded-2xl" />
        ) : classes.length === 0 ? (
          <div className="glass-card rounded-2xl p-6 text-center">
            <p className="text-muted-foreground text-sm">No upcoming classes</p>
          </div>
        ) : (
          <div
            className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory"
            style={{ scrollbarWidth: "none" }}
          >
            {classes.slice(0, 5).map((cls) => (
              <div
                key={cls.classId.toString()}
                className="glass-card-glow rounded-2xl p-4 flex-shrink-0 w-[280px] snap-start"
              >
                <div className="flex items-start justify-between mb-3">
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background: `${getDanceStyleColor(cls.danceStyle)}33`,
                      color: getDanceStyleColor(cls.danceStyle),
                    }}
                  >
                    {cls.danceStyle}
                  </span>
                  {checkedInIds.has(cls.classId.toString()) && (
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      style={{
                        background: "oklch(0.7 0.17 145 / 0.2)",
                        color: "oklch(0.7 0.17 145)",
                      }}
                    >
                      ✓ Checked In
                    </span>
                  )}
                </div>
                <h4 className="font-bold text-foreground text-base mb-1">
                  {cls.title}
                </h4>
                <p className="text-muted-foreground text-xs mb-1">
                  with {cls.instructorName}
                </p>
                <div className="flex items-center gap-3 text-muted-foreground text-xs mb-4">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {formatDate(cls.dateTimestamp)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {cls.timeText}
                  </span>
                </div>
                {!isAdmin && !checkedInIds.has(cls.classId.toString()) && (
                  <button
                    type="button"
                    onClick={() => checkInMutation.mutate(cls.classId)}
                    disabled={checkInMutation.isPending}
                    className="w-full py-2 rounded-xl text-white text-sm font-semibold purple-gradient"
                    style={{
                      boxShadow: "0 2px 12px oklch(0.55 0.22 290 / 0.3)",
                    }}
                  >
                    Check In
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Stats Section */}
      <section>
        <h3 className="font-semibold text-base text-foreground mb-3">
          My Stats
        </h3>
        <div className="glass-card rounded-2xl p-4 flex items-center justify-around">
          <DonutChart
            value={
              attendance.filter((a) => a.status === AttendanceStatus.present)
                .length
            }
            max={Math.max(classes.length, 1)}
            label="Attendance"
            sublabel={`${attendance.filter((a) => a.status === AttendanceStatus.present).length}/${classes.length} Classes`}
          />
          <div className="w-px h-16 bg-border" />
          <div className="flex flex-col items-center gap-1">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{ background: "oklch(0.55 0.22 290 / 0.15)" }}
            >
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <span className="text-xs font-semibold text-foreground">
              Progress
            </span>
            <span className="text-[10px] text-muted-foreground">Active</span>
          </div>
          <div className="w-px h-16 bg-border" />
          <div className="flex flex-col items-center gap-1">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{
                background:
                  latestFee?.status === "paid"
                    ? "oklch(0.7 0.17 145 / 0.15)"
                    : "oklch(0.65 0.18 50 / 0.15)",
              }}
            >
              <DollarSign
                className="w-5 h-5"
                style={{
                  color:
                    latestFee?.status === "paid"
                      ? "oklch(0.7 0.17 145)"
                      : "oklch(0.65 0.18 50)",
                }}
              />
            </div>
            <span className="text-xs font-semibold text-foreground">Fees</span>
            <span
              className="text-[10px]"
              style={{
                color:
                  latestFee?.status === "paid"
                    ? "oklch(0.7 0.17 145)"
                    : "oklch(0.65 0.18 50)",
              }}
            >
              {latestFee?.status === "paid"
                ? "Paid"
                : latestFee
                  ? "Pending"
                  : "N/A"}
            </span>
          </div>
        </div>
      </section>

      {/* Recent Announcements */}
      {announcements.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-base text-foreground">
              Announcements
            </h3>
            <button
              type="button"
              onClick={() => onTabChange("announcements")}
              className="flex items-center gap-1 text-primary text-xs"
            >
              View all <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-2">
            {announcements.map((a) => (
              <div
                key={a.announcementId.toString()}
                className="glass-card rounded-xl p-3 flex items-start gap-3"
              >
                <Megaphone className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {a.title}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {a.body}
                  </p>
                </div>
                {a.isImportant && (
                  <span
                    className="flex-shrink-0 text-[10px] px-2 py-0.5 rounded-full"
                    style={{
                      background: "oklch(0.65 0.18 50 / 0.2)",
                      color: "oklch(0.65 0.18 50)",
                    }}
                  >
                    !
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
