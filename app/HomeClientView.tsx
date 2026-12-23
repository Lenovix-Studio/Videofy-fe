"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/header";
import { Sidebar } from "@/components/sidebar";
import { VideoCard } from "@/components/VideoCard";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/Pagination";
import { getVideosClient } from "@/lib/api/client";
import { Video } from "@/lib/types";

interface HomeClientViewProps {
  initialVideos: Video[];
  initialTotalPages: number;
  initialPage: number;
  initialSearch: string;
  initialError?: string | null;
}

export function HomeClientView({
  initialVideos,
  initialTotalPages,
  initialPage,
  initialSearch,
  initialError = null,
}: HomeClientViewProps) {
  const pathname = usePathname();

  const [videos, setVideos] = useState<Video[]>(initialVideos);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [debouncedQuery, setDebouncedQuery] = useState(initialSearch);

  const hasMountedRef = useRef(false);
  const initialQueryRef = useRef({
    page: initialPage,
    search: initialSearch,
  });

  useEffect(() => {
    if (initialError) {
      toast.error("Fetch Error: " + initialError);
    }
  }, [initialError]);

  const syncBrowserUrl = useCallback(
    (page: number, search: string, replace = false) => {
      const params = new URLSearchParams();
      if (page > 1) {
        params.set("page", page.toString());
      }
      const trimmed = search.trim();
      if (trimmed) {
        params.set("search", trimmed);
      }

      const query = params.toString();
      const url = query ? `${pathname}?${query}` : pathname;
      if (replace) {
        window.history.replaceState(null, "", url);
      } else {
        window.history.pushState(null, "", url);
      }
    },
    [pathname],
  );

  const updatePage = useCallback(
    (page: number, replace = false) => {
      const nextPage = page > 0 ? page : 1;
      setCurrentPage(nextPage);
      syncBrowserUrl(nextPage, searchQuery, replace);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [searchQuery, syncBrowserUrl],
  );

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const parsedPage = Number(params.get("page"));
      const nextPage =
        Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
      const nextSearch = params.get("search")?.trim() ?? "";
      setCurrentPage(nextPage);
      setSearchQuery(nextSearch);
      setDebouncedQuery(nextSearch);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);

    return () => clearTimeout(handler);
  }, [searchQuery]);

  const fetchVideos = useCallback(
    async (pageNum: number, search: string, signal: AbortSignal) => {
      setIsLoading(true);
      try {
        const result = await getVideosClient(
          { page: pageNum, limit: 15, search },
          signal,
        );
        const maxPage = Math.max(result.meta.totalPages, 1);
        setTotalPages(result.meta.totalPages);
        if (pageNum > maxPage) {
          setCurrentPage(maxPage);
          syncBrowserUrl(maxPage, search, true);
          return;
        }
        setVideos(result.data);
      } catch (error: unknown) {
        if (signal.aborted) return;
        const message =
          error instanceof Error ? error.message : "Gagal mengambil data video";
        toast.error("Fetch Error: " + message);
      } finally {
        if (!signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [syncBrowserUrl],
  );

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      const matchesInitial =
        currentPage === initialQueryRef.current.page &&
        debouncedQuery.trim() === initialQueryRef.current.search;
      if (matchesInitial && !initialError) {
        return;
      }
    }

    syncBrowserUrl(currentPage, debouncedQuery, true);
    const controller = new AbortController();
    void fetchVideos(currentPage, debouncedQuery, controller.signal);

    return () => {
      controller.abort();
    };
  }, [currentPage, debouncedQuery, fetchVideos, initialError, syncBrowserUrl]);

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
                onChange={(e) => {
                  const value = e.target.value;
                  setSearchQuery(value);
                  setCurrentPage(1);
                }}
                placeholder="Search videos..."
                className="h-10 w-full rounded-full bg-muted/50 pl-10 pr-4 text-sm focus-visible:ring-1"
              />
            </div>
          </div>
        }
      />
      <Sidebar />

      <div className="flex pt-12">
        <main className="w-full lg:ml-52">
          <div className="mx-auto max-w-[1650px] px-5 py-8 lg:px-8">
            {videos.length === 0 && !isLoading ? (
              <div className="py-20 text-center text-muted-foreground">
                <p className="text-lg font-medium">
                  {searchQuery
                    ? `Tidak ada video dengan kata kunci "${searchQuery}".`
                    : "Belum ada video yang diunggah."}
                </p>
              </div>
            ) : (
              <>
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={updatePage}
                  disabled={isLoading}
                  className="pb-4"
                />
                <div
                  className={`grid grid-cols-1 gap-x-5 gap-y-4 transition-opacity sm:grid-cols-2 lg:grid-cols-5 ${
                    isLoading ? "opacity-60" : "opacity-100"
                  }`}
                >
                  {videos.map((video, index) => (
                    <VideoCard
                      key={video.id}
                      video={video}
                      priority={index < 5}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
