import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Megaphone, Plus, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useActor } from "../hooks/useActor";

interface Props {
  isAdmin: boolean;
}

export default function AnnouncementsPage({ isAdmin }: Props) {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", body: "", isImportant: false });

  const announcementsQuery = useQuery({
    queryKey: ["announcements"],
    queryFn: () => actor!.getAllAnnouncements(),
    enabled: !!actor,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error();
      await actor.createAnnouncement(
        form.title,
        form.body,
        BigInt(Date.now()),
        form.isImportant,
      );
    },
    onSuccess: () => {
      toast.success("Announcement posted");
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
      queryClient.invalidateQueries({ queryKey: ["unread"] });
      setShowForm(false);
      setForm({ title: "", body: "", isImportant: false });
    },
    onError: () => toast.error("Failed to post"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error();
      await actor.deleteAnnouncement(id);
    },
    onSuccess: () => {
      toast.success("Deleted");
      queryClient.invalidateQueries({ queryKey: ["announcements"] });
    },
    onError: () => toast.error("Delete failed"),
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error();
      await actor.markAnnouncementAsRead(id);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["unread"] }),
  });

  const announcements = (announcementsQuery.data ?? []).sort((a, b) =>
    Number(b.postedAt - a.postedAt),
  );

  const formatDate = (ts: bigint) =>
    new Date(Number(ts)).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="pb-4 px-4 pt-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-xl text-foreground">
          Announcements
        </h2>
        {isAdmin && (
          <Button
            size="sm"
            onClick={() => setShowForm(true)}
            className="purple-gradient text-white border-0 rounded-xl"
          >
            <Plus className="w-4 h-4 mr-1" /> Post
          </Button>
        )}
      </div>

      {announcementsQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center">
          <Megaphone className="w-10 h-10 text-primary mx-auto mb-3" />
          <p className="text-muted-foreground">No announcements yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((a) => (
            <button
              type="button"
              key={a.announcementId.toString()}
              className="glass-card rounded-2xl p-4 w-full text-left"
              style={
                a.isImportant
                  ? { borderColor: "oklch(0.65 0.18 50 / 0.4)" }
                  : {}
              }
              onClick={() => markReadMutation.mutate(a.announcementId)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {a.isImportant && (
                      <span
                        className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                        style={{
                          background: "oklch(0.65 0.18 50 / 0.2)",
                          color: "oklch(0.65 0.18 50)",
                        }}
                      >
                        <Star className="w-2.5 h-2.5" fill="currentColor" />{" "}
                        Important
                      </span>
                    )}
                    <span className="text-[10px] text-muted-foreground">
                      {formatDate(a.postedAt)}
                    </span>
                  </div>
                  <h3 className="font-bold text-foreground">{a.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{a.body}</p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMutation.mutate(a.announcementId);
                    }}
                    className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center"
                    style={{ background: "oklch(0.6 0.22 25 / 0.15)" }}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </button>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="bg-card border-border mx-4 rounded-2xl">
          <DialogHeader>
            <DialogTitle>New Announcement</DialogTitle>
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
              <Label className="text-xs text-muted-foreground">Message</Label>
              <Textarea
                value={form.body}
                onChange={(e) =>
                  setForm((f) => ({ ...f, body: e.target.value }))
                }
                className="mt-1"
                rows={4}
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={form.isImportant}
                onCheckedChange={(v) =>
                  setForm((f) => ({ ...f, isImportant: v }))
                }
              />
              <Label className="text-sm text-muted-foreground">
                Mark as Important
              </Label>
            </div>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending || !form.title}
              className="w-full purple-gradient text-white border-0 rounded-xl"
            >
              {createMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              Post Announcement
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
