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
  ChevronDown,
  ChevronUp,
  DollarSign,
  Edit2,
  Instagram,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Music,
  Pause,
  Phone,
  Play,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import type { UserProfile } from "../backend";
import {
  ExternalBlob,
  FeeStatus,
  Variant_admin_student,
  Variant_audio_video,
} from "../backend";
import { useActor } from "../hooks/useActor";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

interface Props {
  profile: UserProfile;
  isAdmin: boolean;
  onProfileUpdate: (p: UserProfile) => Promise<void>;
}

export default function ProfilePage({
  profile,
  isAdmin,
  onProfileUpdate,
}: Props) {
  const { clear, identity } = useInternetIdentity();
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const principal = identity?.getPrincipal();

  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [showMedia, setShowMedia] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showFees, setShowFees] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [mediaUploadOpen, setMediaUploadOpen] = useState(false);
  const [mediaForm, setMediaForm] = useState({
    title: "",
    description: "",
    mediaType: Variant_audio_video.audio,
  });
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const mediaFileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const mediaQuery = useQuery({
    queryKey: ["media"],
    queryFn: () => actor!.getMediaLibrary(),
    enabled: !!actor,
  });

  const feesQuery = useQuery({
    queryKey: ["myFees", principal?.toString()],
    queryFn: () => actor!.getFeeRecordsByStudent(principal!),
    enabled: !!actor && !!principal && !isAdmin,
  });

  const allFeesQuery = useQuery({
    queryKey: ["allFees"],
    queryFn: () => actor!.getAllFeeRecords(),
    enabled: !!actor && isAdmin,
  });

  const studentsQuery = useQuery({
    queryKey: ["students"],
    queryFn: () => actor!.getAllStudentProfiles(),
    enabled: !!actor && isAdmin,
  });

  const uploadMediaMutation = useMutation({
    mutationFn: async () => {
      if (!actor || !mediaFile) throw new Error();
      const bytes = new Uint8Array(await mediaFile.arrayBuffer());
      const blob =
        ExternalBlob.fromBytes(bytes).withUploadProgress(setUploadProgress);
      await actor.addMediaItem(
        mediaForm.title,
        mediaForm.mediaType,
        blob,
        mediaForm.description,
      );
    },
    onSuccess: () => {
      toast.success("Media uploaded");
      queryClient.invalidateQueries({ queryKey: ["media"] });
      setMediaUploadOpen(false);
      setMediaFile(null);
      setMediaForm({
        title: "",
        description: "",
        mediaType: Variant_audio_video.audio,
      });
      setUploadProgress(0);
    },
    onError: () => toast.error("Upload failed"),
  });

  const deleteMediaMutation = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error();
      await actor.deleteMediaItem(id);
    },
    onSuccess: () => {
      toast.success("Deleted");
      queryClient.invalidateQueries({ queryKey: ["media"] });
    },
  });

  const updateFeeMutation = useMutation({
    mutationFn: async ({
      studentId,
      month,
      status,
    }: { studentId: string; month: string; status: FeeStatus }) => {
      if (!actor) throw new Error();
      const { Principal } = await import("@icp-sdk/core/principal");
      const p = Principal.fromText(studentId);
      await actor.createOrUpdateFeeRecord(p, month, status, "");
    },
    onSuccess: () => {
      toast.success("Fee updated");
      queryClient.invalidateQueries({ queryKey: ["allFees"] });
    },
    onError: () => toast.error("Update failed"),
  });

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      await onProfileUpdate({ ...profile, ...editForm });
      setEditMode(false);
      toast.success("Profile updated");
    } catch {
      toast.error("Update failed");
    } finally {
      setSavingProfile(false);
    }
  };

  const mediaItems = mediaQuery.data ?? [];
  const myFees = feesQuery.data ?? [];
  const allFees = allFeesQuery.data ?? [];
  const students = studentsQuery.data ?? [];
  const initials = profile.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="pb-6 px-4 pt-4 space-y-4">
      {/* Profile Card */}
      <div className="glass-card-glow rounded-2xl p-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl purple-gradient flex items-center justify-center text-white font-bold text-xl shadow-purple-glow flex-shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            {editMode ? (
              <div className="space-y-2">
                <Input
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, name: e.target.value }))
                  }
                  className="h-8 text-sm"
                  placeholder="Name"
                />
                <Input
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, email: e.target.value }))
                  }
                  className="h-8 text-sm"
                  placeholder="Email"
                />
                <Input
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  className="h-8 text-sm"
                  placeholder="Phone"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleSaveProfile}
                    disabled={savingProfile}
                    className="purple-gradient text-white border-0 rounded-lg"
                  >
                    {savingProfile ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      "Save"
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditMode(false)}
                    className="rounded-lg"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="font-bold text-foreground text-lg">
                  {profile.name}
                </h2>
                <p className="text-muted-foreground text-xs">{profile.email}</p>
                <p className="text-muted-foreground text-xs">{profile.phone}</p>
                <span
                  className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{
                    background: isAdmin
                      ? "oklch(0.55 0.22 290 / 0.2)"
                      : "oklch(0.65 0.18 200 / 0.2)",
                    color: isAdmin
                      ? "oklch(0.65 0.2 290)"
                      : "oklch(0.65 0.18 200)",
                  }}
                >
                  {isAdmin ? "Admin" : "Student"}
                </span>
              </>
            )}
          </div>
          {!editMode && (
            <button
              type="button"
              onClick={() => setEditMode(true)}
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "oklch(0.22 0.025 290)" }}
            >
              <Edit2 className="w-3.5 h-3.5 text-foreground" />
            </button>
          )}
        </div>
      </div>

      {/* Fee Status (Student) */}
      {!isAdmin && (
        <CollapsibleSection
          title="My Fees"
          icon={<DollarSign className="w-4 h-4" />}
          open={showFees}
          onToggle={() => setShowFees((v) => !v)}
        >
          {feesQuery.isLoading ? (
            <Skeleton className="h-16" />
          ) : myFees.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-3">
              No fee records
            </p>
          ) : (
            <div className="space-y-2">
              {myFees.map((f) => (
                <div
                  key={`fee-my-${f.month}`}
                  className="flex items-center justify-between p-3 rounded-xl"
                  style={{ background: "oklch(0.16 0.02 290)" }}
                >
                  <span className="text-sm text-foreground">{f.month}</span>
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background:
                        f.status === FeeStatus.paid
                          ? "oklch(0.7 0.17 145 / 0.2)"
                          : "oklch(0.65 0.18 50 / 0.2)",
                      color:
                        f.status === FeeStatus.paid
                          ? "oklch(0.7 0.17 145)"
                          : "oklch(0.65 0.18 50)",
                    }}
                  >
                    {f.status === FeeStatus.paid ? "Paid" : "Pending"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CollapsibleSection>
      )}

      {/* Admin Panel */}
      {isAdmin && (
        <CollapsibleSection
          title="Admin Panel"
          icon={<Edit2 className="w-4 h-4" />}
          open={showAdminPanel}
          onToggle={() => setShowAdminPanel((v) => !v)}
        >
          <div className="space-y-4">
            {/* Students */}
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">
                Students ({students.length})
              </h4>
              {studentsQuery.isLoading ? (
                <Skeleton className="h-16" />
              ) : students.length === 0 ? (
                <p className="text-muted-foreground text-xs">No students yet</p>
              ) : (
                <div className="space-y-2">
                  {students.map((s) => (
                    <div
                      key={`student-${s.email || s.name}`}
                      className="flex items-center gap-3 p-2 rounded-xl"
                      style={{ background: "oklch(0.16 0.02 290)" }}
                    >
                      <div className="w-8 h-8 rounded-full purple-gradient flex items-center justify-center text-white text-xs font-bold">
                        {s.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {s.name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {s.email}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Fee Management */}
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">
                Fee Records
              </h4>
              {allFeesQuery.isLoading ? (
                <Skeleton className="h-16" />
              ) : allFees.length === 0 ? (
                <p className="text-muted-foreground text-xs">No fee records</p>
              ) : (
                <div className="space-y-2">
                  {allFees.map((f) => (
                    <div
                      key={`adminfee-${f.studentId.toString()}-${f.month}`}
                      className="flex items-center justify-between p-2 rounded-xl"
                      style={{ background: "oklch(0.16 0.02 290)" }}
                    >
                      <div>
                        <p className="text-xs font-mono text-muted-foreground">
                          {f.studentId.toString().slice(0, 12)}...
                        </p>
                        <p className="text-xs text-foreground">{f.month}</p>
                      </div>
                      <Select
                        value={f.status}
                        onValueChange={(v) =>
                          updateFeeMutation.mutate({
                            studentId: f.studentId.toString(),
                            month: f.month,
                            status: v as FeeStatus,
                          })
                        }
                      >
                        <SelectTrigger className="w-24 h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border">
                          <SelectItem value={FeeStatus.paid}>Paid</SelectItem>
                          <SelectItem value={FeeStatus.pending}>
                            Pending
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CollapsibleSection>
      )}

      {/* Media Library */}
      <CollapsibleSection
        title="Media Library"
        icon={<Music className="w-4 h-4" />}
        open={showMedia}
        onToggle={() => setShowMedia((v) => !v)}
        action={
          isAdmin ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMediaUploadOpen(true);
              }}
              className="w-6 h-6 rounded-full flex items-center justify-center"
              style={{ background: "oklch(0.55 0.22 290 / 0.2)" }}
            >
              <Plus className="w-3 h-3 text-primary" />
            </button>
          ) : undefined
        }
      >
        {mediaQuery.isLoading ? (
          <Skeleton className="h-16" />
        ) : mediaItems.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-3">
            No media yet
          </p>
        ) : (
          <div className="space-y-2">
            {mediaItems.map((item) => {
              const url = item.externalBlob.getDirectURL();
              const isAudio = item.mediaType === Variant_audio_video.audio;
              const isPlaying = playingId === item.mediaId.toString();
              return (
                <div
                  key={item.mediaId.toString()}
                  className="flex items-center gap-3 p-3 rounded-xl"
                  style={{ background: "oklch(0.16 0.02 290)" }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: "oklch(0.55 0.22 290 / 0.15)" }}
                  >
                    {isAudio ? (
                      <Music className="w-5 h-5 text-primary" />
                    ) : (
                      <Video className="w-5 h-5 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {item.description}
                    </p>
                  </div>
                  {isAudio ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (isPlaying) {
                          audioRef.current?.pause();
                          setPlayingId(null);
                        } else {
                          setPlayingId(item.mediaId.toString());
                          if (audioRef.current) {
                            audioRef.current.src = url;
                            audioRef.current.play();
                          }
                        }
                      }}
                      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 purple-gradient"
                    >
                      {isPlaying ? (
                        <Pause className="w-3.5 h-3.5 text-white" />
                      ) : (
                        <Play className="w-3.5 h-3.5 text-white" />
                      )}
                    </button>
                  ) : (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 purple-gradient"
                    >
                      <Play className="w-3.5 h-3.5 text-white" />
                    </a>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => deleteMediaMutation.mutate(item.mediaId)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ background: "oklch(0.6 0.22 25 / 0.15)" }}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <audio
          ref={audioRef}
          onEnded={() => setPlayingId(null)}
          className="hidden"
        >
          <track kind="captions" />
        </audio>
      </CollapsibleSection>

      {/* About / Contact */}
      <CollapsibleSection
        title="About the Studio"
        icon={<MapPin className="w-4 h-4" />}
        open={showAbout}
        onToggle={() => setShowAbout((v) => !v)}
      >
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Rhythm & Blue Dance Studio is where passion meets movement. We offer
            classes for all skill levels in a welcoming, energetic environment.
          </p>
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
            <span>123 Rhythm Street, Dance City, DC 10001</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Phone className="w-4 h-4 text-primary flex-shrink-0" />
            <span>+1 (555) 123-4567</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Mail className="w-4 h-4 text-primary flex-shrink-0" />
            <span>info@rhythmandblue.studio</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Instagram className="w-4 h-4 text-primary flex-shrink-0" />
            <span>@rhythmandblue</span>
          </div>
          <div className="pt-2 border-t border-border">
            <p className="text-xs text-muted-foreground">
              Studio Hours: Mon–Sat 8AM–9PM
            </p>
          </div>
        </div>
      </CollapsibleSection>

      {/* Logout */}
      <button
        type="button"
        onClick={clear}
        className="w-full py-3 rounded-2xl flex items-center justify-center gap-2 text-destructive font-semibold text-sm"
        style={{
          background: "oklch(0.6 0.22 25 / 0.1)",
          border: "1px solid oklch(0.6 0.22 25 / 0.2)",
        }}
      >
        <LogOut className="w-4 h-4" />
        Sign Out
      </button>

      {/* Media Upload Dialog */}
      <Dialog open={mediaUploadOpen} onOpenChange={setMediaUploadOpen}>
        <DialogContent className="bg-card border-border mx-4 rounded-2xl">
          <DialogHeader>
            <DialogTitle>Upload Media</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-muted-foreground">Type</Label>
              <Select
                value={mediaForm.mediaType}
                onValueChange={(v) =>
                  setMediaForm((f) => ({
                    ...f,
                    mediaType: v as Variant_audio_video,
                  }))
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value={Variant_audio_video.audio}>
                    Audio
                  </SelectItem>
                  <SelectItem value={Variant_audio_video.video}>
                    Video
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Title</Label>
              <Input
                value={mediaForm.title}
                onChange={(e) =>
                  setMediaForm((f) => ({ ...f, title: e.target.value }))
                }
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">
                Description
              </Label>
              <Textarea
                value={mediaForm.description}
                onChange={(e) =>
                  setMediaForm((f) => ({ ...f, description: e.target.value }))
                }
                className="mt-1"
                rows={2}
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">File</Label>
              <button
                type="button"
                className="mt-1 border-2 border-dashed border-border rounded-xl p-4 text-center cursor-pointer hover:border-primary transition-colors w-full"
                onClick={() => mediaFileRef.current?.click()}
              >
                <input
                  ref={mediaFileRef}
                  type="file"
                  className="hidden"
                  accept="audio/*,video/*"
                  onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
                />
                {mediaFile ? (
                  <p className="text-sm text-foreground">{mediaFile.name}</p>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    Tap to choose file
                  </p>
                )}
              </button>
            </div>
            {uploadProgress > 0 && uploadProgress < 100 && (
              <div
                className="w-full h-2 rounded-full"
                style={{ background: "oklch(0.22 0.025 290)" }}
              >
                <div
                  className="h-2 rounded-full bg-primary transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
            <Button
              onClick={() => uploadMediaMutation.mutate()}
              disabled={!mediaFile || uploadMediaMutation.isPending}
              className="w-full purple-gradient text-white border-0 rounded-xl"
            >
              {uploadMediaMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  {uploadProgress}%
                </>
              ) : (
                "Upload"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CollapsibleSection({
  title,
  icon,
  open,
  onToggle,
  children,
  action,
}: {
  title: string;
  icon: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="glass-card rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-primary">{icon}</span>
          <span className="font-semibold text-foreground text-sm">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          {action}
          {open ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </div>
      </button>
      {open && (
        <div className="px-4 pb-4 border-t border-border/50">
          <div className="pt-3">{children}</div>
        </div>
      )}
    </div>
  );
}
