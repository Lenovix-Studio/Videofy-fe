"use client";

import {
  useState,
  useRef,
  useEffect,
  KeyboardEvent,
  ClipboardEvent,
} from "react";
import {
  Upload,
  FileVideo,
  X,
  CheckCircle2,
  Tag,
  Link as LinkIcon,
  ImageIcon,
  Loader2,
  ArrowUpFromLine,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Header } from "@/components/header";
import { Badge } from "@/components/ui/badge";
import { SelectedPhoto, SelectedVideo, TagOption } from "@/lib/types";
import { getTagsClient, uploadVideoWithProgress } from "@/lib/api/client";

interface UploadClientViewProps {
  initialTags: TagOption[];
}

export function UploadClientView({ initialTags }: UploadClientViewProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState("");
  const [selectedVideos, setSelectedVideos] = useState<SelectedVideo[]>([]);
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedPhoto[]>([]);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbPreview, setThumbPreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [skipEncode, setSkipEncode] = useState(true);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [videoTagInputs, setVideoTagInputs] = useState<Record<string, string>>(
    {},
  );
  const [generalTags, setGeneralTags] = useState<string[]>([]);
  const [generalTagInput, setGeneralTagInput] = useState("");
  const [activeTagVideoId, setActiveTagVideoId] = useState<string | null>(null);
  const [availableTags, setAvailableTags] = useState<TagOption[]>(initialTags);
  const [isFetchingTags, setIsFetchingTags] = useState(false);

  const tagInput = activeTagVideoId
    ? (videoTagInputs[activeTagVideoId] ?? "")
    : generalTagInput;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const hasMountedTagsRef = useRef(false);

  // Fetch tag
  useEffect(() => {
    if (!hasMountedTagsRef.current) {
      hasMountedTagsRef.current = true;
      if (!tagInput.trim() && initialTags.length > 0) {
        return;
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsFetchingTags(true);
      try {
        const data = await getTagsClient(
          { limit: 20, search: tagInput.trim() || undefined },
          controller.signal,
        );
        setAvailableTags(data);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Gagal mengambil data tag:", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsFetchingTags(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [tagInput, initialTags.length]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleAddMediaFiles(e.dataTransfer.files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) handleAddMediaFiles(e.target.files);
    e.currentTarget.value = "";
  };

  const handleAddMediaFiles = (files: FileList | File[]) => {
    const candidates = Array.from(files);
    const emptyFiles = candidates.filter((file) => file.size === 0);
    if (emptyFiles.length > 0) {
      toast.error(
        `${emptyFiles.length} file rusak atau kosong (0 byte): ${emptyFiles.map((file) => file.name).join(", ")}. Pilih ulang file yang valid.`,
      );
    }

    const validCandidates = candidates.filter((file) => file.size > 0);
    const videoFiles = validCandidates.filter(
      (file) =>
        file.type.startsWith("video/") ||
        file.name.toLowerCase().endsWith(".ts"),
    );
    const imageFiles = validCandidates.filter((file) =>
      file.type.startsWith("image/"),
    );
    const unknownFiles = validCandidates.filter(
      (file) =>
        !file.type.startsWith("video/") &&
        !file.type.startsWith("image/") &&
        !file.name.toLowerCase().endsWith(".ts"),
    );

    if (unknownFiles.length > 0) {
      toast.error("Format tidak didukung. Gunakan file video atau gambar.");
    }
    if (videoFiles.length > 0) handleAddVideoFiles(videoFiles);
    if (imageFiles.length > 0) handleAddPhotos(imageFiles);
  };

  const handleAddVideoFiles = (files: FileList | File[]) => {
    const candidates = Array.from(files);
    const emptyFiles = candidates.filter((file) => file.size === 0);
    if (emptyFiles.length > 0) {
      toast.error(
        `${emptyFiles.length} file video rusak atau kosong (0 byte). Pilih ulang file yang valid.`,
      );
    }
    const videoFiles = candidates.filter(
      (file) =>
        file.size > 0 &&
        (file.type.startsWith("video/") ||
          file.name.toLowerCase().endsWith(".ts")),
    );

    if (videoFiles.length !== candidates.length) {
      toast.error("Semua file yang dipilih harus berupa video.");
    }
    if (videoFiles.length === 0) return;

    if (selectedVideos.length === 0 && !title.trim()) {
      setTitle(videoFiles[0].name.replace(/\.[^/.]+$/, ""));
    }

    const newVideos = videoFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      tags: [],
    }));
    setSelectedVideos((previous) => [...previous, ...newVideos]);
  };

  const handleRemoveVideo = (videoId: string) => {
    const video = selectedVideos.find((item) => item.id === videoId);
    if (!video) return;

    URL.revokeObjectURL(video.previewUrl);
    setSelectedVideos((previous) =>
      previous.filter((item) => item.id !== videoId),
    );
    setVideoTagInputs((previous) => {
      const next = { ...previous };
      delete next[videoId];
      return next;
    });
    if (activeTagVideoId === videoId) setActiveTagVideoId(null);
  };

  const handleAddPhotos = (files: FileList | File[] | null) => {
    if (!files) return;

    const selected = Array.from(files);
    const emptyFiles = selected.filter((file) => file.size === 0);
    if (emptyFiles.length > 0) {
      toast.error(
        "File gambar rusak atau kosong (0 byte). Pilih ulang foto yang valid.",
      );
    }
    const imageFiles = selected.filter(
      (file) => file.size > 0 && file.type.startsWith("image/"),
    );
    if (imageFiles.length !== selected.length) {
      toast.error("Semua foto tambahan harus berupa gambar.");
    }

    if (imageFiles.length === 0) return;

    const newPhotos = imageFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setSelectedPhotos((previous) => [...previous, ...newPhotos]);
  };

  const handleRemovePhoto = (photoId: string) => {
    const photo = selectedPhotos.find((item) => item.id === photoId);
    if (!photo) return;

    URL.revokeObjectURL(photo.previewUrl);
    setSelectedPhotos((previous) =>
      previous.filter((selected) => selected.id !== photoId),
    );
  };

  const handleThumbSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size === 0) {
      toast.error(
        "File thumbnail rusak atau kosong (0 byte). Pilih gambar lain.",
      );
    } else if (file && file.type.startsWith("image/")) {
      setThumbnailFile(file);
      setThumbPreview(URL.createObjectURL(file));
    } else {
      toast.error("File thumbnail harus berupa gambar!");
    }
    e.currentTarget.value = "";
  };

  const handleRemoveThumb = () => {
    setThumbnailFile(null);
    if (thumbPreview) URL.revokeObjectURL(thumbPreview);
    setThumbPreview(null);
    if (thumbInputRef.current) thumbInputRef.current.value = "";
  };

  const handlePreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedVideos.length === 0) {
      toast.error("Silakan pilih file video terlebih dahulu.");
      return;
    }

    if (!title.trim()) {
      toast.error("Judul video wajib diisi.");
      return;
    }

    if (activeTagVideoId && tagInput.trim()) {
      addVideoTags(activeTagVideoId, [tagInput]);
    } else if (!activeTagVideoId && generalTagInput.trim()) {
      addGeneralTags([generalTagInput]);
    }

    setShowConfirmDialog(true);
  };

  const addVideoTags = (videoId: string, values: string[]) => {
    const tagsToAdd = values
      .flatMap((value) => value.split(/,|\n/))
      .map((tag) => tag.trim())
      .filter(Boolean);

    setSelectedVideos((previous) =>
      previous.map((video) => {
        if (video.id !== videoId) return video;

        const tags = [...video.tags];
        tagsToAdd.forEach((tag) => {
          if (
            !tags.some((current) => current.toLowerCase() === tag.toLowerCase())
          ) {
            tags.push(tag);
          }
        });
        return { ...video, tags };
      }),
    );
    setVideoTagInputs((previous) => ({ ...previous, [videoId]: "" }));
  };

  const removeVideoTag = (videoId: string, tagToRemove: string) => {
    setSelectedVideos((previous) =>
      previous.map((video) =>
        video.id === videoId
          ? {
              ...video,
              tags: video.tags.filter((tag) => tag !== tagToRemove),
            }
          : video,
      ),
    );
  };

  const handleVideoTagPaste = (
    videoId: string,
    e: ClipboardEvent<HTMLInputElement>,
  ) => {
    const pastedText = e.clipboardData.getData("text");
    if (pastedText.includes(",") || pastedText.includes("\n")) {
      e.preventDefault();
      addVideoTags(videoId, [pastedText]);
    }
  };

  const handleVideoTagKeyDown = (
    videoId: string,
    e: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addVideoTags(videoId, [videoTagInputs[videoId] ?? ""]);
    } else if (
      e.key === "Backspace" &&
      !(videoTagInputs[videoId] ?? "") &&
      selectedVideos.find((video) => video.id === videoId)?.tags.length
    ) {
      const video = selectedVideos.find((item) => item.id === videoId);
      if (video?.tags.length) {
        removeVideoTag(videoId, video.tags[video.tags.length - 1]);
      }
    }
  };

  const addGeneralTags = (values: string[]) => {
    const tagsToAdd = values
      .flatMap((value) => value.split(/,|\n/))
      .map((tag) => tag.trim())
      .filter(Boolean);
    setGeneralTags((previous) => {
      const next = [...previous];
      tagsToAdd.forEach((tag) => {
        if (
          !next.some((current) => current.toLowerCase() === tag.toLowerCase())
        ) {
          next.push(tag);
        }
      });
      return next;
    });
    setGeneralTagInput("");
  };

  const removeGeneralTag = (tagToRemove: string) => {
    setGeneralTags((previous) => previous.filter((tag) => tag !== tagToRemove));
  };

  // Eksekusi API Upload Video
  const executeUpload = async () => {
    setShowConfirmDialog(false);
    setIsUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append("title", title.trim());
    if (description) formData.append("description", description);
    if (source) formData.append("source", source);
    formData.append(
      "videoTags",
      JSON.stringify(
        selectedVideos.map((video) =>
          video.tags.length > 0 ? video.tags : generalTags,
        ),
      ),
    );
    formData.append("skipEncode", String(skipEncode));
    selectedVideos.forEach((video) => formData.append("video", video.file));
    if (thumbnailFile) {
      selectedVideos.forEach(() => formData.append("thumbnail", thumbnailFile));
    }
    selectedPhotos.forEach((photo) => formData.append("photos", photo.file));

    try {
      await uploadVideoWithProgress(formData, (percent) => {
        setUploadProgress(percent);
      });

      setIsUploading(false);
      setIsSuccess(true);
      const DURATION = 2000;
      toast.custom(
        () => (
          <div className="flex w-full max-w-sm flex-col gap-2.5 rounded-lg border bg-background p-4 shadow-lg text-foreground">
            <div className="flex items-center gap-2.5">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <p className="text-sm font-medium">
                Post berisi {selectedVideos.length} video berhasil diunggah.
                Membuka beranda...
              </p>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-emerald-500 transition-all ease-linear"
                style={{ animation: `shrink ${DURATION}ms linear forwards` }}
              />
            </div>
          </div>
        ),
        { duration: DURATION },
      );

      setTimeout(() => {
        window.location.reload();
      }, DURATION);
    } catch (error: unknown) {
      setIsUploading(false);
      const detail =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan jaringan atau server.";
      toast.error(detail);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <Header
        center={
          <>
            <h1 className="text-base font-semibold tracking-tight">
              Upload Video
            </h1>
          </>
        }
        right={
          <>
            {!isSuccess && (
              <Button
                type="button"
                size="sm"
                onClick={handlePreSubmit}
                disabled={
                  selectedVideos.length === 0 || !title.trim() || isUploading
                }
                className="gap-1.5 font-medium shadow-sm transition-all"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Mengunggah...</span>
                  </>
                ) : (
                  <>
                    <ArrowUpFromLine className="h-4 w-4" />
                    <span>Publish</span>
                  </>
                )}
              </Button>
            )}
          </>
        }
      />

      <main className="mx-auto max-w-[1700px] px-4 pt-24">
        <form onSubmit={handlePreSubmit}>
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(260px,0.9fr)_minmax(300px,1fr)_minmax(420px,1.35fr)]">
            <Card className="border bg-card/70">
              <CardContent className="space-y-5 p-4 sm:p-5">
                <div className="space-y-3">
                  <div>
                    <Label className="flex items-center gap-2 text-sm font-semibold">
                      <ImageIcon className="h-4 w-4 text-primary" />
                      Thumbnail Custom
                    </Label>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Dipakai untuk semua video.
                    </p>
                  </div>
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleThumbSelect}
                    className="hidden"
                    disabled={isUploading}
                  />
                  <div
                    onClick={() =>
                      !isUploading && thumbInputRef.current?.click()
                    }
                    className="group relative aspect-video cursor-pointer overflow-hidden rounded-xl border-2 border-dashed bg-muted/20"
                  >
                    {thumbPreview ? (
                      <img
                        src={thumbPreview}
                        alt="Pratinjau thumbnail"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
                        <ImageIcon className="h-8 w-8" />
                        <span className="text-xs">Pilih thumbnail</span>
                      </div>
                    )}
                    {thumbnailFile && (
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleRemoveThumb();
                        }}
                        className="absolute right-2 top-2 h-8 w-8"
                        title="Hapus thumbnail"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-3 border-t pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <Label className="text-sm font-semibold">
                        Foto / Gambar
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {selectedPhotos.length} foto dipilih
                      </p>
                    </div>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(event) => {
                        handleAddPhotos(event.currentTarget.files);
                        event.currentTarget.value = "";
                      }}
                      onClick={(event) => event.stopPropagation()}
                      className="hidden"
                      disabled={isUploading}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={isUploading}
                    >
                      <ImageIcon className="mr-2 h-4 w-4" />
                      Tambah
                    </Button>
                  </div>

                  {selectedPhotos.length > 0 ? (
                    <div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1">
                      {selectedPhotos.map((photo) => (
                        <div
                          key={photo.id}
                          className="group relative aspect-square overflow-hidden rounded-lg border bg-muted/20"
                        >
                          <img
                            src={photo.previewUrl}
                            alt={photo.file.name}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-x-0 bottom-0 truncate bg-black/65 px-2 py-1 text-[11px] text-white">
                            {photo.file.name}
                          </div>
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            onClick={() => handleRemovePhoto(photo.id)}
                            disabled={isUploading}
                            className="absolute right-1.5 top-1.5 h-7 w-7 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                            title="Hapus foto"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex aspect-[4/2.3] flex-col items-center justify-center rounded-xl border border-dashed text-muted-foreground">
                      <ImageIcon className="h-7 w-7" />
                      <p className="mt-2 text-xs">Belum ada foto</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border bg-card/70 lg:col-span-2 xl:col-span-1">
              <CardContent className="p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <Label className="flex items-center gap-2 text-sm font-semibold">
                      <FileVideo className="h-4 w-4 text-primary" />
                      Pratinjau Video
                    </Label>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {selectedVideos.length} video dalam urutan playlist
                    </p>
                  </div>
                  {isUploading && (
                    <span className="text-xs font-semibold text-primary">
                      {uploadProgress}%
                    </span>
                  )}
                </div>

                {selectedVideos.length > 0 ? (
                  <div
                    aria-label="Video dalam post"
                    className="max-h-165 space-y-3 overflow-y-auto pr-1"
                  >
                    {selectedVideos.map((video, index) => {
                      const videoTagInput = videoTagInputs[video.id] ?? "";
                      const unselectedAvailableTags = availableTags.filter(
                        (tag) =>
                          !video.tags.some(
                            (selected) =>
                              selected.toLowerCase() === tag.name.toLowerCase(),
                          ),
                      );
                      return (
                        <Card
                          key={video.id}
                          className="overflow-hidden border bg-background/70"
                        >
                          <CardContent className="p-3">
                            <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
                              {video.file.name.toLowerCase().endsWith(".ts") ? (
                                <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-white">
                                  <FileVideo className="h-7 w-7 text-primary" />
                                  <span className="text-xs text-white/75">
                                    Pratinjau tersedia setelah konversi MP4
                                  </span>
                                </div>
                              ) : (
                                <video
                                  src={video.previewUrl}
                                  controls
                                  className="h-full w-full object-contain"
                                />
                              )}
                              <span className="absolute left-2 top-2 rounded bg-black/75 px-2 py-1 text-xs font-medium text-white">
                                {index + 1}
                              </span>
                            </div>

                            <div className="mt-3 flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h4
                                  className="truncate text-sm font-semibold"
                                  title={video.file.name}
                                >
                                  {video.file.name}
                                </h4>
                                <p className="text-xs text-muted-foreground">
                                  {(video.file.size / (1024 * 1024)).toFixed(2)}{" "}
                                  MB
                                </p>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemoveVideo(video.id)}
                                disabled={isUploading}
                                className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                title="Hapus video"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>

                            <div className="mt-3 space-y-2 border-t pt-3">
                              <Label
                                htmlFor={`video-tags-${video.id}`}
                                className="flex items-center gap-1.5 text-xs font-medium"
                              >
                                <Tag className="h-3.5 w-3.5" />
                                Tag khusus video
                              </Label>
                              <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border bg-background p-2">
                                {video.tags.map((tag) => (
                                  <Badge
                                    key={tag}
                                    variant="secondary"
                                    className="flex items-center gap-1 py-1 pl-2.5 pr-1 text-xs"
                                  >
                                    {tag}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        removeVideoTag(video.id, tag)
                                      }
                                      disabled={isUploading}
                                      aria-label={`Hapus tag ${tag}`}
                                      className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </Badge>
                                ))}
                                <Input
                                  id={`video-tags-${video.id}`}
                                  value={videoTagInput}
                                  onFocus={() => setActiveTagVideoId(video.id)}
                                  onChange={(event) =>
                                    setVideoTagInputs((previous) => ({
                                      ...previous,
                                      [video.id]: event.target.value,
                                    }))
                                  }
                                  onKeyDown={(event) =>
                                    handleVideoTagKeyDown(video.id, event)
                                  }
                                  onPaste={(event) =>
                                    handleVideoTagPaste(video.id, event)
                                  }
                                  disabled={isUploading}
                                  placeholder={
                                    video.tags.length === 0
                                      ? "Cari atau tambah tag..."
                                      : "Tambah tag..."
                                  }
                                  className="h-6 min-w-28 flex-1 border-0 p-0 text-sm shadow-none focus-visible:ring-0"
                                />
                              </div>
                              {activeTagVideoId === video.id &&
                                unselectedAvailableTags.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5">
                                    {unselectedAvailableTags
                                      .slice(0, 8)
                                      .map((tag) => (
                                        <button
                                          key={tag.id}
                                          type="button"
                                          onClick={() =>
                                            !isUploading &&
                                            addVideoTags(video.id, [tag.name])
                                          }
                                          disabled={isUploading}
                                        >
                                          <Badge
                                            variant="outline"
                                            className="cursor-pointer px-2.5 py-1 text-xs"
                                          >
                                            + {tag.name}
                                          </Badge>
                                        </button>
                                      ))}
                                  </div>
                                )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`flex min-h-90 flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition-colors ${
                      isDragging
                        ? "border-primary bg-primary/10"
                        : "border-muted-foreground/25"
                    }`}
                  >
                    <FileVideo className="h-10 w-10 text-muted-foreground" />
                    <p className="mt-3 text-sm font-medium">Belum ada video</p>
                    <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                      Pilih atau seret video dan gambar ke area ini.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border bg-card/70 h-fit">
              <CardContent className="flex flex-col p-4 sm:p-5">
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="title" className="text-sm font-medium">
                      Judul Video <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="title"
                      placeholder="Tambahkan judul yang menarik..."
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      disabled={isUploading}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="description"
                      className="text-sm font-medium"
                    >
                      Deskripsi
                    </Label>
                    <Textarea
                      id="description"
                      placeholder="Ceritakan singkat tentang video atau post..."
                      rows={5}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      disabled={isUploading}
                      className="resize-y"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="source"
                      className="flex items-center gap-1.5 text-sm font-medium"
                    >
                      <LinkIcon className="h-4 w-4 text-muted-foreground" />
                      Source
                    </Label>
                    <Input
                      id="source"
                      type="url"
                      placeholder="https://example.com/video-source"
                      value={source}
                      onChange={(e) => setSource(e.target.value)}
                      disabled={isUploading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="general-tags"
                      className="flex items-center gap-1.5 text-sm font-medium"
                    >
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      Tag umum untuk semua video
                    </Label>
                    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-input bg-background p-2">
                      {generalTags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="flex items-center gap-1 py-1 pl-2.5 pr-1 text-xs"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => removeGeneralTag(tag)}
                            disabled={isUploading}
                            aria-label={`Hapus tag umum ${tag}`}
                            className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                      <Input
                        id="general-tags"
                        value={generalTagInput}
                        onFocus={() => setActiveTagVideoId(null)}
                        onChange={(event) =>
                          setGeneralTagInput(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === ",") {
                            event.preventDefault();
                            addGeneralTags([generalTagInput]);
                          }
                        }}
                        onPaste={(event) => {
                          const pastedText =
                            event.clipboardData.getData("text");
                          if (
                            pastedText.includes(",") ||
                            pastedText.includes("\n")
                          ) {
                            event.preventDefault();
                            addGeneralTags([pastedText]);
                          }
                        }}
                        disabled={isUploading}
                        placeholder="Tag default..."
                        className="h-6 min-w-28 flex-1 border-0 p-0 shadow-none focus-visible:ring-0"
                      />
                    </div>
                    {activeTagVideoId === null &&
                      availableTags.filter(
                        (tag) =>
                          !generalTags.some(
                            (selected) =>
                              selected.toLowerCase() === tag.name.toLowerCase(),
                          ),
                      ).length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {availableTags
                            .filter(
                              (tag) =>
                                !generalTags.some(
                                  (selected) =>
                                    selected.toLowerCase() ===
                                    tag.name.toLowerCase(),
                                ),
                            )
                            .slice(0, 8)
                            .map((tag) => (
                              <button
                                key={tag.id}
                                type="button"
                                onClick={() =>
                                  !isUploading && addGeneralTags([tag.name])
                                }
                                disabled={isUploading}
                              >
                                <Badge
                                  variant="outline"
                                  className="cursor-pointer px-2.5 py-1 text-xs"
                                >
                                  + {tag.name}
                                </Badge>
                              </button>
                            ))}
                        </div>
                      )}
                  </div>
                </div>

                <div className="mt-auto space-y-3 pt-5">
                  <label
                    htmlFor="skip-encode"
                    className="flex cursor-pointer items-start gap-3 rounded-xl border bg-background p-3"
                  >
                    <input
                      id="skip-encode"
                      type="checkbox"
                      checked={skipEncode}
                      onChange={(event) => setSkipEncode(event.target.checked)}
                      disabled={isUploading}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                    />
                    <div>
                      <span className="text-sm font-semibold">
                        Lewati encode
                      </span>
                      <p className="text-xs text-muted-foreground">
                        File .ts tetap dikonversi agar dapat diputar.
                      </p>
                    </div>
                  </label>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*,image/*,.ts"
                    multiple
                    onChange={handleFileSelect}
                    onClick={(event) => event.stopPropagation()}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="h-11 w-full gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    Pilih Video atau Gambar
                  </Button>
                  <p className="text-center text-[11px] text-muted-foreground">
                    Bisa dipilih sekaligus; sistem akan mengelompokkan otomatis.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </form>
      </main>

      {/* AlertDialog Konfirmasi Publish */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Unggah Video</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin mempublikasikan video{" "}
              <strong className="text-foreground">
                {selectedVideos.length} video
              </strong>{" "}
              sebagai satu post dengan judul{" "}
              <strong className="text-foreground">{title}</strong>?
              {!thumbnailFile && (
                <span className="block mt-2 text-xs text-amber-600 dark:text-amber-400">
                  * Thumbnail akan dibuat otomatis dari frame detik ke-1 video.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={executeUpload}>
              Ya, Publikasikan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
