"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, Play, Grid, Hash, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/header";
import { Sidebar } from "@/components/sidebar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { VideoPostBadge } from "@/components/VideoPostBadge";
import { getTagsClient, getTagVideosClient } from "@/lib/api/client";
import { getMediaUrl } from "@/lib/helper";
import { TagItem, TagVideoItem } from "@/lib/types";

interface TagsClientViewProps {
  initialTags: TagItem[];
  initialVideos: TagVideoItem[];
  initialHasMore: boolean;
  initialSelectedTag: string | null;
  initialSearch: string;
  initialError?: string | null;
}

export function TagsClientView({
  initialTags,
  initialVideos,
  initialHasMore,
  initialSelectedTag,
  initialSearch,
  initialError = null,
}: TagsClientViewProps) {
  const [tagsList, setTagsList] = useState<TagItem[]>(initialTags);
  const [selectedTag, setSelectedTag] = useState<string | null>(
    initialSelectedTag,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [searchTagQuery, setSearchTagQuery] = useState(initialSearch);
  const [debouncedSearchQuery, setDebouncedSearchQuery] =
    useState(initialSearch);
  const [filteredVideos, setFilteredVideos] =
    useState<TagVideoItem[]>(initialVideos);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [isVideoLoading, setIsVideoLoading] = useState(false);

  const hasMountedTagsRef = useRef(false);
  const hasMountedVideosRef = useRef(false);

  useEffect(() => {
    if (initialError) {
      toast.error(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchTagQuery);
    }, 400);

    return () => clearTimeout(handler);
  }, [searchTagQuery]);

  useEffect(() => {
    if (!hasMountedTagsRef.current) {
      hasMountedTagsRef.current = true;
      if (debouncedSearchQuery === initialSearch && !initialError) {
        return;
      }
    }

    const controller = new AbortController();
    const fetchTags = async () => {
      try {
        setIsLoading(true);
        const data = await getTagsClient(
          { limit: 20, search: debouncedSearchQuery },
          controller.signal,
        );
        setTagsList(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat memuat data tag.";
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void fetchTags();
    return () => controller.abort();
  }, [debouncedSearchQuery, initialSearch, initialError]);

  useEffect(() => {
    if (!hasMountedVideosRef.current) {
      hasMountedVideosRef.current = true;
      if (selectedTag === initialSelectedTag && page === 1 && !initialError) {
        return;
      }
    }

    const controller = new AbortController();
    const fetchVideosByTag = async () => {
      setIsVideoLoading(true);
      try {
        const result = await getTagVideosClient(
          { tagId: selectedTag, page, limit: 8 },
          controller.signal,
        );

        const mappedVideos: TagVideoItem[] = result.data.map((video) => ({
          id: video.id,
          title: video.title,
          thumbnail: getMediaUrl(video.thumbnailUrl),
          duration: `${Math.floor(video.duration / 60)}:${String(video.duration % 60).padStart(2, "0")}`,
          post: video.post ?? null,
          date: new Date(video.createdAt).toLocaleDateString("id-ID", {
            year: "numeric",
            month: "long",
            day: "numeric",
            timeZone: "Asia/Jakarta",
          }),
        }));

        setFilteredVideos((prev) =>
          page === 1 ? mappedVideos : [...prev, ...mappedVideos],
        );
        setHasMore(page < result.meta.totalPages);
      } catch (error) {
        if (controller.signal.aborted) return;
        const message =
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat mengambil data video.";
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsVideoLoading(false);
        }
      }
    };

    void fetchVideosByTag();
    return () => controller.abort();
  }, [selectedTag, page, initialSelectedTag, initialError]);

  const handleSelectTag = (tagId: string | null) => {
    setSelectedTag(tagId);
    setPage(1);
    setFilteredVideos([]);
  };

  const activeTagName =
    tagsList.find((t) => t.id === selectedTag)?.name || "Semua Video";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header
        center={
          <div className="flex max-w-2xl flex-1">
            <div className="relative w-full">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchTagQuery}
                onChange={(e) => setSearchTagQuery(e.target.value)}
                type="text"
                placeholder="Cari tag atau genre..."
                className="h-10 w-full rounded-full bg-muted/50 pl-10 pr-4 text-sm focus-visible:ring-1"
              />
            </div>
          </div>
        }
      />

      <Sidebar />

      <main className="lg:pl-52 pt-20 pb-12 px-4 lg:px-8">
        <div className="mx-auto max-w-[1600px] space-y-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <Hash className="h-4 w-4" /> Pilih Kategori / Tag
            </div>

            {isLoading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground animate-pulse">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memuat kategori...
              </div>
            )}

            {!isLoading && (
              <div className="flex flex-wrap gap-2">
                {tagsList.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Tidak ada tag tersedia.
                  </p>
                ) : (
                  tagsList.map((tag) => {
                    const isActive = selectedTag === tag.id;
                    return (
                      <Button
                        key={tag.id}
                        variant={isActive ? "default" : "outline"}
                        size="sm"
                        onClick={() =>
                          handleSelectTag(isActive ? null : tag.id)
                        }
                        className="rounded-full gap-1.5 text-xs transition"
                      >
                        <span>{tag.name}</span>
                        <Badge
                          variant={isActive ? "secondary" : "ghost"}
                          className="ml-1 rounded-full px-1.5 py-0 text-[10px]"
                        >
                          {tag.count}
                        </Badge>
                      </Button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="text-lg font-semibold tracking-tight">
                Video dengan Tag:{" "}
                <span className="text-primary">{activeTagName}</span>
              </h2>
              <span className="text-xs text-muted-foreground">
                Menampilkan {filteredVideos.length} video
              </span>
            </div>

            {isVideoLoading && page === 1 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground animate-pulse">
                <Loader2 className="h-8 w-8 animate-spin mb-2" />
                Memuat video...
              </div>
            ) : filteredVideos.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredVideos.map((video) => (
                  <Card
                    key={video.id}
                    className="group overflow-hidden border-none bg-transparent shadow-none pt-0"
                  >
                    <CardContent className="p-0 space-y-3">
                      <Link
                        href={`/watch/${video.id}`}
                        className="block relative"
                      >
                        <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
                          <img
                            src={video.thumbnail}
                            alt={video.title}
                            className="h-full w-full object-cover transition"
                          />

                          <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/40">
                            <div className="flex h-12 w-12 scale-90 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-lg transition group-hover:scale-100 group-hover:opacity-100">
                              <Play className="ml-0.5 h-5 w-5 fill-current" />
                            </div>
                          </div>

                          <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-xs font-medium text-white">
                            {video.duration}
                          </span>
                        </div>
                      </Link>

                      <div className="space-y-1 px-4">
                        <Link href={`/watch/${video.id}`}>
                          <h3 className="line-clamp-1 text-sm font-semibold leading-snug transition group-hover:text-primary">
                            {video.title}
                          </h3>
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {video.date}
                        </p>
                        <VideoPostBadge post={video.post} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Grid className="h-8 w-8" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">Tidak Ada Video</h3>
                <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                  Belum ada video yang dikategorikan ke dalam tag ini.
                </p>
                <Button
                  onClick={() => handleSelectTag(null)}
                  variant="outline"
                  className="mt-4 rounded-full"
                >
                  Lihat Semua Tag
                </Button>
              </div>
            )}

            {hasMore && (
              <div className="flex justify-center pt-8">
                <Button
                  onClick={() => setPage((prev) => prev + 1)}
                  disabled={isVideoLoading}
                  variant="outline"
                  className="rounded-full px-6"
                >
                  {isVideoLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Memuat...
                    </>
                  ) : (
                    "Muat Lebih Banyak Video"
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
