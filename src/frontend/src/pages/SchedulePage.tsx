import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  Clock,
  Edit2,
  Loader2,
  Plus,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { DanceClass } from "../backend";
import { AttendanceStatus } from "../backend";
import { useActor } from "../hooks/useActor";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

const DANCE_STYLES = [
  "Hip Hop",
  "Contemporary",
  "Ballet",
  "Salsa",
  "Jazz",
  "Tap",
  "Ballroom",
  "Break Dance",
];

interface ClassFormData {
  title: string;
  danceStyle: string;
  instructorName: string;
  date: string;
  timeText: string;
  durationMinutes: string;
  description: string;
}

const emptyForm: ClassFormData = {
  title: "",
  danceStyle: "Hip Hop",
  instructorName: "",
  date: "",
  timeText: "",
  durationMinutes: "60",
  description: "",
};

interface Props {
  isAdmin: boolean;
}

export default function SchedulePage({ isAdmin }: Props) {
  const { actor } = useActor();
  const { identity } = useInternetIdentity();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editClass, setEditClass] = useState<DanceClass | null>(null);
  const [form, setForm] = useState<ClassFormData>(emptyForm);
  const [viewAttendance, setViewAttendance] = useState<DanceClass | null>(null);

  const classesQuery = useQuery({
    queryKey: ["upcomingClasses"],
    queryFn: () => actor!.getUpcomingClasses(),
    enabled: !!actor,
  });

  const attendanceQuery = useQuery({
    queryKey: ["myAttendance", identity?.getPrincipal().toString()],
    queryFn: () => actor!.getAttendanceByStudent(identity!.getPrincipal()),
    enabled: !!actor && !!identity,
  });

  const classAttendanceQuery = useQuery({
    queryKey: ["classAttendance", viewAttendance?.classId.toString()],
    queryFn: () => actor!.getAttendanceByClass(viewAttendance!.classId),
    enabled: !!actor && !!viewAttendance,
  });

  const createMutation = useMutation({
    mutationFn: async (f: ClassFormData) => {
      if (!actor) throw new Error();
      const ts = BigInt(new Date(f.date).getTime());
      await actor.createClass(
        f.title,
        f.danceStyle,
        f.instructorName,
        ts,
        f.timeText,
        BigInt(Number.parseInt(f.durationMinutes)),
        f.description,
      );
    },
    onSuccess: () => {
      toast.success("Class created");
      queryClient.invalidateQueries({ queryKey: ["upcomingClasses"] });
      setShowForm(false);
      setForm(emptyForm);
    },
    onError: () => toast.error("Failed to create class"),
  });

  const updateMutation = useMutation({
    mutationFn: async (f: ClassFormData) => {
      if (!actor || !editClass) throw new Error();
      const ts = BigInt(new Date(f.date).getTime());
      await actor.updateClass(
        editClass.classId,
        f.title,
        f.danceStyle,
        f.instructorName,
        ts,
        f.timeText,
        BigInt(Number.parseInt(f.durationMinutes)),
        f.description,
      );
    },
    onSuccess: () => {
      toast.success("Class updated");
      queryClient.invalidateQueries({ queryKey: ["upcomingClasses"] });
      setEditClass(null);
      setForm(emptyForm);
    },
    onError: () => toast.error("Failed to update class"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (classId: bigint) => {
      if (!actor) throw new Error();
      await actor.deleteClass(classId);
    },
    onSuccess: () => {
      toast.success("Class deleted");
      queryClient.invalidateQueries({ queryKey: ["upcomingClasses"] });
    },
    onError: () => toast.error("Failed to delete class"),
  });

  const checkInMutation = useMutation({
    mutationFn: async (classId: bigint) => {
      if (!actor || !identity) throw new Error();
      await actor.markAttendance(
        classId,
        identity.getPrincipal(),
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
  const myAttendance = attendanceQuery.data ?? [];
  const checkedInIds = new Set(
    myAttendance
      .filter((a) => a.status === AttendanceStatus.present)
      .map((a) => a.classId.toString()),
  );

  const startEdit = (cls: DanceClass) => {
    setEditClass(cls);
    const d = new Date(Number(cls.dateTimestamp));
    setForm({
      title: cls.title,
      danceStyle: cls.danceStyle,
      instructorName: cls.instructorName,
      date: d.toISOString().split("T")[0],
      timeText: cls.timeText,
      durationMinutes: cls.durationMinutes.toString(),
      description: cls.description,
    });
  };

  const formatDate = (ts: bigint) =>
    new Date(Number(ts)).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

  return (
    <div className="pb-4 px-4 pt-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-xl text-foreground">
          Class Schedule
        </h2>
        {isAdmin && (
          <Button
            size="sm"
            onClick={() => {
              setShowForm(true);
              setForm(emptyForm);
            }}
            className="purple-gradient text-white border-0 rounded-xl"
          >
            <Plus className="w-4 h-4 mr-1" /> Add Class
          </Button>
        )}
      </div>

      {classesQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : classes.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center">
          <Calendar className="w-10 h-10 text-primary mx-auto mb-3" />
          <p className="text-muted-foreground">No classes scheduled</p>
        </div>
      ) : (
        <div className="space-y-3">
          {classes.map((cls) => (
            <div
              key={cls.classId.toString()}
              className="glass-card rounded-2xl p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      style={{
                        background: "oklch(0.55 0.22 290 / 0.2)",
                        color: "oklch(0.65 0.2 290)",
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
                        ✓ Attending
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-foreground">{cls.title}</h3>
                  <div className="flex items-center gap-3 text-muted-foreground text-xs mt-1">
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {cls.instructorName}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(cls.dateTimestamp)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {cls.timeText}
                    </span>
                  </div>
                  {cls.description && (
                    <p className="text-muted-foreground text-xs mt-1 truncate">
                      {cls.description}
                    </p>
                  )}
                </div>
                {isAdmin ? (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(cls)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ background: "oklch(0.55 0.22 290 / 0.15)" }}
                    >
                      <Edit2 className="w-3.5 h-3.5 text-primary" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(cls.classId)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ background: "oklch(0.6 0.22 25 / 0.15)" }}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewAttendance(cls)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ background: "oklch(0.22 0.025 290)" }}
                    >
                      <User className="w-3.5 h-3.5 text-foreground" />
                    </button>
                  </div>
                ) : (
                  !checkedInIds.has(cls.classId.toString()) && (
                    <button
                      type="button"
                      onClick={() => checkInMutation.mutate(cls.classId)}
                      disabled={checkInMutation.isPending}
                      className="flex-shrink-0 px-3 py-1.5 rounded-xl text-white text-xs font-semibold purple-gradient"
                    >
                      Check In
                    </button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Class Form Dialog */}
      <Dialog
        open={showForm || !!editClass}
        onOpenChange={(open) => {
          if (!open) {
            setShowForm(false);
            setEditClass(null);
          }
        }}
      >
        <DialogContent className="bg-card border-border mx-4 rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {editClass ? "Edit Class" : "Add New Class"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-muted-foreground">Title</Label>
              <Input
                value={form.title}
                onChange={(e) =>
                  setForm((f) => ({ ...f, title: e.target.value }))
                }
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">
                Dance Style
              </Label>
              <Select
                value={form.danceStyle}
                onValueChange={(v) => setForm((f) => ({ ...f, danceStyle: v }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  {DANCE_STYLES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">
                Instructor
              </Label>
              <Input
                value={form.instructorName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, instructorName: e.target.value }))
                }
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs text-muted-foreground">Date</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, date: e.target.value }))
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Time</Label>
                <Input
                  placeholder="6:00 PM"
                  value={form.timeText}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, timeText: e.target.value }))
                  }
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">
                Duration (min)
              </Label>
              <Input
                type="number"
                value={form.durationMinutes}
                onChange={(e) =>
                  setForm((f) => ({ ...f, durationMinutes: e.target.value }))
                }
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">
                Description
              </Label>
              <Textarea
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                className="mt-1"
                rows={2}
              />
            </div>
            <Button
              onClick={() =>
                editClass
                  ? updateMutation.mutate(form)
                  : createMutation.mutate(form)
              }
              disabled={createMutation.isPending || updateMutation.isPending}
              className="w-full purple-gradient text-white border-0 rounded-xl"
            >
              {createMutation.isPending || updateMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              {editClass ? "Save Changes" : "Create Class"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Attendance Dialog */}
      <Dialog
        open={!!viewAttendance}
        onOpenChange={(open) => {
          if (!open) setViewAttendance(null);
        }}
      >
        <DialogContent className="bg-card border-border mx-4 rounded-2xl">
          <DialogHeader>
            <DialogTitle>Attendance: {viewAttendance?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {classAttendanceQuery.data?.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-4">
                No attendance records
              </p>
            ) : (
              classAttendanceQuery.data?.map((r) => (
                <div
                  key={r.studentId.toString()}
                  className="flex items-center justify-between p-2 rounded-lg"
                  style={{ background: "oklch(0.18 0.02 290)" }}
                >
                  <span className="text-sm text-foreground font-mono text-xs">
                    {r.studentId.toString().slice(0, 16)}...
                  </span>
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background:
                        r.status === AttendanceStatus.present
                          ? "oklch(0.7 0.17 145 / 0.2)"
                          : "oklch(0.6 0.22 25 / 0.2)",
                      color:
                        r.status === AttendanceStatus.present
                          ? "oklch(0.7 0.17 145)"
                          : "oklch(0.6 0.22 25)",
                    }}
                  >
                    {r.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
