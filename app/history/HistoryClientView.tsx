"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { History, Play, Trash2, Search, Clock } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/header";
import { Sidebar } from "@/components/sidebar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VideoPostBadge } from "@/components/VideoPostBadge";
import { deleteHistoryItemClient, getHistoryClient } from "@/lib/api/client";
import { getMediaUrl } from "@/lib/helper";
import { HistoryGroup, HistoryMeta } from "@/lib/types";

interface HistoryClientViewProps {
  initialHistoryGroups: HistoryGroup[];
  initialMeta: HistoryMeta | null;
  initialError?: string | null;
}

export function HistoryClientView({
  initialHistoryGroups,
  initialMeta,
  initialError = null,
}: HistoryClientViewProps) {
  const [historyGroups, setHistoryGroups] =
    useState<HistoryGroup[]>(initialHistoryGroups);
  const [meta, setMeta] = useState<HistoryMeta | null>(initialMeta);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (initialError) {
      toast.error(initialError);
    }
  }, [initialError]);

  const refreshHistory = async () => {
    try {
      const data = await getHistoryClient();
      setHistoryGroups(data.historyGroups || []);
      setMeta(data.meta || null);
    } catch (error) {
      console.error("Error fetching history:", error);
    }
  };

  const handleRemoveHistory = async (targetId: string) => {
    setHistoryGroups((prevGroups) =>
      prevGroups
        .map((group) => ({
          ...group,
          videos: group.videos.filter(
            (v) => v.id !== targetId && v.historyId !== targetId,
          ),
        }))
        .filter((group) => group.videos.length > 0),
    );

    setMeta((prevMeta) => {
      if (!prevMeta) return null;
      return {
        ...prevMeta,
        totalVideos: Math.max(0, prevMeta.totalVideos - 1),
      };
    });

    try {
      await deleteHistoryItemClient(targetId);
      await refreshHistory();
    } catch (error) {
      console.error("Error deleting history:", error);
      toast.error("Gagal menghapus item riwayat.");
      await refreshHistory();
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header
        center={
          <div className="flex max-w-2xl flex-1">
            <div className="relative w-full">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari di riwayat tontonan..."
                className="h-10 w-full rounded-full bg-muted/50 pl-10 pr-4 text-sm focus-visible:ring-1"
              />
            </div>
          </div>
        }
      />
      <Sidebar />

      <main className="lg:pl-52 pt-20 pb-12 px-4 lg:px-8">
        <div className="mx-auto max-w-[1600px] space-y-6">
          {(meta?.totalVideos ?? 0) > 0 ? (
            <div className="space-y-8">
              {historyGroups.map((group) => {
                const filteredVideos = group.videos.filter((video) =>
                  video.title.toLowerCase().includes(searchQuery.toLowerCase()),
                );

                if (filteredVideos.length === 0) return null;

                return (
                  <div key={group.group} className="space-y-4">
                    <h2 className="text-lg font-semibold tracking-tight text-foreground/90 border-b pb-1">
                      {group.group}
                    </h2>

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {filteredVideos.map((video) => (
                        <Card
                          key={video.historyId}
                          className="group overflow-hidden border-none bg-transparent shadow-none pt-0"
                        >
                          <CardContent className="p-0 space-y-3">
                            <Link
                              href={`/watch/${video.id}`}
                              className="block relative"
                            >
                              <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
                                <img
                                  src={getMediaUrl(video.thumbnail)}
                                  alt={video.title}
                                  className="h-full w-full object-cover"
                                />

                                <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/40">
                                  <div className="flex h-12 w-12 scale-90 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-lg transition group-hover:scale-100 group-hover:opacity-100">
                                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    void handleRemoveHistory(video.historyId);
                                  }}
                                  title="Hapus dari Riwayat"
                                  className="absolute top-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-destructive hover:text-destructive-foreground opacity-0 group-hover:opacity-100"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>

                                <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-xs font-medium text-white">
                                  {video.duration}
                                </span>
                              </div>
                            </Link>

                            <div className="flex items-start justify-between gap-2 px-1">
                              <div className="min-w-0 flex-1 space-y-1">
                                <Link href={`/watch/${video.id}`}>
                                  <h3 className="line-clamp-1 text-sm font-semibold leading-snug transition group-hover:text-primary">
                                    {video.title}
                                  </h3>
                                </Link>
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3" />
                                  <span>Ditonton: {video.watchedAt}</span>
                                </div>
                                <VideoPostBadge post={video.post} />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <History className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">
                Riwayat Tontonan Kosong
              </h3>
              <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                Video yang telah kamu tonton akan secara otomatis muncul di
                halaman ini.
              </p>
              <Button
                className="mt-6 rounded-full"
                nativeButton={false}
                render={<Link href="/">Mulai Menonton</Link>}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
