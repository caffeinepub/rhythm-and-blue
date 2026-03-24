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
import { Image as ImageIcon, Loader2, Play, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ExternalBlob, Variant_video_photo } from "../backend";
import { useActor } from "../hooks/useActor";

interface Props {
  isAdmin: boolean;
}

export default function GalleryPage({ isAdmin }: Props) {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const [showUpload, setShowUpload] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxType, setLightboxType] = useState<"photo" | "video">("photo");
  const [uploadForm, setUploadForm] = useState({
    title: "",
    description: "",
    mediaType: Variant_video_photo.photo,
  });
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const galleryQuery = useQuery({
    queryKey: ["gallery"],
    queryFn: () => actor!.getGallery(),
    enabled: !!actor,
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!actor || !file) throw new Error("No file");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const blob =
        ExternalBlob.fromBytes(bytes).withUploadProgress(setUploadProgress);
      await actor.addGalleryItem(
        uploadForm.title,
        uploadForm.mediaType,
        blob,
        uploadForm.description,
      );
    },
    onSuccess: () => {
      toast.success("Uploaded!");
      queryClient.invalidateQueries({ queryKey: ["gallery"] });
      setShowUpload(false);
      setFile(null);
      setUploadProgress(0);
      setUploadForm({
        title: "",
        description: "",
        mediaType: Variant_video_photo.photo,
      });
    },
    onError: () => toast.error("Upload failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error();
      await actor.deleteGalleryItem(id);
    },
    onSuccess: () => {
      toast.success("Deleted");
      queryClient.invalidateQueries({ queryKey: ["gallery"] });
    },
    onError: () => toast.error("Delete failed"),
  });

  const items = galleryQuery.data ?? [];

  const openLightbox = (url: string, type: "photo" | "video") => {
    setLightboxUrl(url);
    setLightboxType(type);
  };

  return (
    <div className="pb-4 px-4 pt-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-xl text-foreground">
          Gallery
        </h2>
        {isAdmin && (
          <Button
            size="sm"
            onClick={() => setShowUpload(true)}
            className="purple-gradient text-white border-0 rounded-xl"
          >
            <Plus className="w-4 h-4 mr-1" /> Upload
          </Button>
        )}
      </div>

      {galleryQuery.isLoading ? (
        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="aspect-square rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center">
          <ImageIcon className="w-10 h-10 text-primary mx-auto mb-3" />
          <p className="text-muted-foreground">No photos or videos yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1.5">
          {items.map((item) => {
            const url = item.externalBlob.getDirectURL();
            const isVideo = item.mediaType === Variant_video_photo.video;
            return (
              <button
                type="button"
                key={item.galleryId.toString()}
                className="relative aspect-square rounded-xl overflow-hidden group cursor-pointer"
                style={{ background: "oklch(0.14 0.02 290)" }}
                onClick={() => openLightbox(url, isVideo ? "video" : "photo")}
              >
                {isVideo ? (
                  <div className="w-full h-full flex items-center justify-center">
                    <video className="w-full h-full object-cover">
                      <source src={url} />
                      <track kind="captions" />
                    </video>
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <Play className="w-8 h-8 text-white" fill="white" />
                    </div>
                  </div>
                ) : (
                  <img
                    src={url}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMutation.mutate(item.galleryId);
                    }}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 fade-in"
          aria-modal="true"
          aria-label="Gallery lightbox"
        >
          <button
            type="button"
            className="absolute inset-0 w-full h-full"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close lightbox"
          />
          <button
            type="button"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center z-10"
            onClick={() => setLightboxUrl(null)}
          >
            <X className="w-5 h-5 text-white" />
          </button>
          {lightboxType === "video" ? (
            <video
              src={lightboxUrl}
              controls
              autoPlay
              className="max-w-full max-h-full rounded-xl relative z-10"
            >
              <track kind="captions" />
            </video>
          ) : (
            <img
              src={lightboxUrl}
              alt="Gallery item"
              className="max-w-full max-h-full rounded-xl object-contain relative z-10"
            />
          )}
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="bg-card border-border mx-4 rounded-2xl">
          <DialogHeader>
            <DialogTitle>Upload to Gallery</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-muted-foreground">Type</Label>
              <Select
                value={uploadForm.mediaType}
                onValueChange={(v) =>
                  setUploadForm((f) => ({
                    ...f,
                    mediaType: v as Variant_video_photo,
                  }))
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value={Variant_video_photo.photo}>
                    Photo
                  </SelectItem>
                  <SelectItem value={Variant_video_photo.video}>
                    Video
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Title</Label>
              <Input
                value={uploadForm.title}
                onChange={(e) =>
                  setUploadForm((f) => ({ ...f, title: e.target.value }))
                }
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">
                Description
              </Label>
              <Textarea
                value={uploadForm.description}
                onChange={(e) =>
                  setUploadForm((f) => ({ ...f, description: e.target.value }))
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
                onClick={() => fileRef.current?.click()}
              >
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  accept="image/*,video/*"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                {file ? (
                  <p className="text-sm text-foreground">{file.name}</p>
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
              onClick={() => uploadMutation.mutate()}
              disabled={!file || uploadMutation.isPending}
              className="w-full purple-gradient text-white border-0 rounded-xl"
            >
              {uploadMutation.isPending ? (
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
