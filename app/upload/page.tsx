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
import { Progress } from "@/components/ui/progress";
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
import { BACKEND_URL } from "@/lib/constant";

export default function UploadPage() {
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
  const [availableTags, setAvailableTags] = useState<TagOption[]>([]);
  const [isFetchingTags, setIsFetchingTags] = useState(false);

  const tagInput = activeTagVideoId
    ? (videoTagInputs[activeTagVideoId] ?? "")
    : generalTagInput;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = "Upload | Videofy";
  }, []);

  // Fetch tag
  useEffect(() => {
    const timer = setTimeout(async () => {
      setIsFetchingTags(true);
      try {
        const queryParams = new URLSearchParams({ limit: "20" });

        if (tagInput.trim()) {
          queryParams.append("search", tagInput.trim());
        }

        const res = await fetch(
          `${BACKEND_URL}/tags?${queryParams.toString()}`,
        );
        if (res.ok) {
          const data: TagOption[] = await res.json();
          setAvailableTags(data);
        }
      } catch (error) {
        console.error("Gagal mengambil data tag:", error);
      } finally {
        setIsFetchingTags(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [tagInput]);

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
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            setUploadProgress(Math.round((event.loaded / event.total) * 100));
          }
        });
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve();
            return;
          }

          let errorMessage = "Gagal mengunggah post.";
          try {
            const response = JSON.parse(xhr.responseText) as {
              message?: string;
            };
            if (response.message) errorMessage = response.message;
          } catch {}
          reject(new Error(errorMessage));
        };
        xhr.onerror = () => reject(new Error("Gagal mengunggah post."));
        xhr.onabort = () => reject(new Error("Unggahan post dibatalkan."));
        xhr.open("POST", `${BACKEND_URL}/videos/upload`);
        xhr.send(formData);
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
          <h1 className="text-base font-semibold tracking-tight">
            Upload Video
          </h1>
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
                    <span>Mengunggah ({uploadProgress}%)...</span>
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

      <main className="mx-auto max-w-4xl px-4 pt-24 pb-16">
        <form onSubmit={handlePreSubmit} className="space-y-8">
          {/* Metadata Section */}
          <div className="space-y-5">
            {/* Title */}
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
              <p className="text-xs text-muted-foreground">
                Judul, deskripsi, dan sumber berlaku untuk semua video. Tag
                diatur untuk setiap video di bawah.
              </p>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description" className="text-sm font-medium">
                Deskripsi
              </Label>
              <Textarea
                id="description"
                placeholder="Ceritakan singkat tentang video kamu..."
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isUploading}
                className="resize-y"
              />
            </div>

            {/* Source */}
            <div className="space-y-2">
              <Label
                htmlFor="source"
                className="text-sm font-medium flex items-center gap-1.5"
              >
                <LinkIcon className="h-4 w-4 text-muted-foreground" /> Source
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
              <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-input bg-background p-2 focus-within:ring-2 focus-within:ring-ring">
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
                  onChange={(event) => setGeneralTagInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === ",") {
                      event.preventDefault();
                      addGeneralTags([generalTagInput]);
                    }
                  }}
                  disabled={isUploading}
                  placeholder="Tambah tag untuk video tanpa tag khusus..."
                  className="h-6 min-w-52 flex-1 border-0 p-0 shadow-none focus-visible:ring-0"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Tag umum dipakai hanya oleh video yang tidak memiliki tag
                sendiri.
              </p>
              {activeTagVideoId === null && availableTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {availableTags
                    .filter(
                      (tag) =>
                        !generalTags.some(
                          (selected) =>
                            selected.toLowerCase() === tag.name.toLowerCase(),
                        ),
                    )
                    .map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => addGeneralTags([tag.name])}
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

          {/* Thumbnail */}
          <div className="space-y-3 pt-2">
            <div>
              <Label className="text-sm font-semibold flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-primary" />
                Thumbnail Custom (Opsional)
              </Label>
              <p className="text-xs text-muted-foreground mt-0.5">
                Thumbnail ini dipakai untuk semua video. Jika dikosongkan,
                thumbnail setiap video dibuat otomatis.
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

            {!thumbnailFile ? (
              <div
                onClick={() => !isUploading && thumbInputRef.current?.click()}
                className={`group flex items-center gap-3 rounded-xl border-2 border-dashed p-3 transition-all cursor-pointer ${
                  isUploading
                    ? "opacity-50 cursor-not-allowed"
                    : "hover:border-primary/50 hover:bg-muted/40"
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                  <ImageIcon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground">
                    Unggah Gambar Custom
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    Format PNG, JPG, WebP (Maks 5MB)
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isUploading}
                  className="shrink-0 h-8 text-xs font-medium"
                >
                  Pilih Gambar
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-2.5 rounded-xl border bg-card/60 backdrop-blur-sm shadow-sm">
                <div className="relative aspect-video h-14 rounded-lg overflow-hidden bg-black/10 border shrink-0">
                  {thumbPreview && (
                    <img
                      src={thumbPreview}
                      alt="Thumbnail Preview"
                      className="h-full w-full object-cover transition-transform hover:scale-105"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                    <span className="text-xs font-semibold truncate text-foreground">
                      {thumbnailFile.name}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {(thumbnailFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleRemoveThumb}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                  disabled={isUploading}
                  title="Hapus Thumbnail"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Video Upload */}
          <div className="space-y-3">
            <Label className="text-base font-semibold flex items-center gap-2">
              <FileVideo className="h-4 w-4 text-primary" />
              Video dalam satu post <span className="text-destructive">*</span>
            </Label>

            <label
              htmlFor="skip-encode"
              className="flex cursor-pointer items-start gap-3 rounded-xl border bg-card/60 p-3 transition-colors hover:bg-muted/40"
            >
              <input
                id="skip-encode"
                type="checkbox"
                checked={skipEncode}
                onChange={(event) => setSkipEncode(event.target.checked)}
                disabled={isUploading}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-input accent-primary"
              />
              <div className="min-w-0 space-y-0.5">
                <span className="text-sm font-semibold">Lewati encode</span>
                <p className="text-xs text-muted-foreground">
                  Centang untuk mengunggah tanpa kompres (ukuran asli, lebih
                  cepat). File .ts tetap di-encode agar dapat diputar.
                </p>
              </div>
            </label>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-all cursor-pointer ${
                isDragging
                  ? "border-primary bg-primary/10 scale-[0.99]"
                  : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,image/*,.ts"
                multiple
                onChange={handleFileSelect}
                onClick={(event) => event.stopPropagation()}
                className="hidden"
              />
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary group-hover:scale-110 transition-transform">
                <Upload className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-foreground">
                Tarik & Lepas video atau gambar untuk post ini
              </h3>
              <p className="mt-1 text-xs text-muted-foreground max-w-xs">
                Pilih video sebanyak yang diperlukan. Urutan di bawah ini
                menjadi urutan playlist. File MPEG-TS (.ts) akan dikonversi ke
                MP4.
              </p>
              <Button
                variant="secondary"
                size="sm"
                type="button"
                className="mt-5 font-medium shadow-sm"
              >
                Pilih File Dari Komputer
              </Button>
            </div>

            {isUploading && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-primary flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Mengunggah satu post...
                  </span>
                  <span className="text-foreground">{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="h-2 rounded-full" />
              </div>
            )}

            {selectedVideos.length > 0 && (
              <div
                aria-label="Video dalam post"
                className="max-h-180 space-y-3 overflow-y-auto overscroll-contain pr-2"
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
                      className="relative overflow-hidden border bg-card/80 shadow-sm"
                    >
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex flex-col gap-4 sm:flex-row">
                          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black sm:w-64 sm:shrink-0">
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
                            <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-1 text-xs font-medium text-white">
                              Video {index + 1}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 space-y-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 space-y-1">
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
                                title="Hapus Video"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Urutan playlist: {index + 1}
                            </p>

                            <div className="space-y-2 border-t pt-3">
                              <Label
                                htmlFor={`video-tags-${video.id}`}
                                className="flex items-center gap-1.5 text-xs font-medium"
                              >
                                <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                                Tag untuk video ini
                              </Label>
                              <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-input bg-background p-2 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                                {video.tags.map((tag) => (
                                  <Badge
                                    key={tag}
                                    variant="secondary"
                                    className="flex items-center gap-1 pl-2.5 pr-1 py-1 text-xs font-normal"
                                  >
                                    {tag}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        removeVideoTag(video.id, tag)
                                      }
                                      disabled={isUploading}
                                      aria-label={`Hapus tag ${tag}`}
                                      className="rounded-full p-0.5 transition-colors hover:bg-muted-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </Badge>
                                ))}
                                <div className="flex min-w-32 flex-1 items-center">
                                  <Input
                                    id={`video-tags-${video.id}`}
                                    type="text"
                                    placeholder={
                                      video.tags.length === 0
                                        ? "Cari atau tambah tag..."
                                        : "Tambah tag..."
                                    }
                                    value={videoTagInput}
                                    onFocus={() =>
                                      setActiveTagVideoId(video.id)
                                    }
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
                                    className="h-6 border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                  />
                                  {activeTagVideoId === video.id &&
                                    isFetchingTags && (
                                      <Loader2 className="ml-1 h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />
                                    )}
                                </div>
                              </div>

                              {activeTagVideoId === video.id &&
                                unselectedAvailableTags.length > 0 && (
                                  <div className="space-y-1.5">
                                    <span className="text-xs text-muted-foreground">
                                      {videoTagInput
                                        ? "Hasil pencarian tag:"
                                        : "Tag populer:"}
                                    </span>
                                    <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pr-1">
                                      {unselectedAvailableTags.map((tag) => (
                                        <button
                                          key={tag.id}
                                          type="button"
                                          onClick={() =>
                                            !isUploading &&
                                            addVideoTags(video.id, [tag.name])
                                          }
                                          disabled={isUploading}
                                          className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                        >
                                          <Badge
                                            variant="outline"
                                            className="cursor-pointer gap-1.5 px-2.5 py-1 text-xs font-normal transition-colors hover:bg-accent hover:text-accent-foreground"
                                          >
                                            <span>+ {tag.name}</span>
                                            <span className="rounded bg-muted px-1.5 text-[10px] text-muted-foreground opacity-70">
                                              {tag.count}
                                            </span>
                                          </Badge>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            <Card className="border bg-card/60">
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Label className="text-sm font-semibold">
                      Foto galeri post (opsional)
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Foto tampil bersama semua video di post ini, bukan
                      thumbnail. Jumlah foto dan ukuran file tidak dibatasi.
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
                    Tambah Foto
                  </Button>
                </div>
                {selectedPhotos.length > 0 && (
                  <div className="max-h-118 overflow-y-auto overscroll-contain pr-1 sm:max-h-58">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {selectedPhotos.map((photo) => (
                        <div
                          key={photo.id}
                          className="relative h-28 overflow-hidden rounded-lg border"
                        >
                          <img
                            src={photo.previewUrl}
                            alt={photo.file.name}
                            className="h-21 w-full object-cover"
                          />
                          <p
                            className="truncate px-2 py-1 text-xs"
                            title={photo.file.name}
                          >
                            {photo.file.name}
                          </p>
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            onClick={() => handleRemovePhoto(photo.id)}
                            disabled={isUploading}
                            className="absolute right-1 top-1 h-7 w-7"
                            title="Hapus foto"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
