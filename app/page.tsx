"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Header } from "@/components/header";
import { Sidebar } from "@/components/sidebar";
import { VideoCard } from "@/components/VideoCard";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/Pagination";
import { Meta, Video } from "@/lib/types";
import { BACKEND_URL } from "@/lib/constant";

function HomePageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [videos, setVideos] = useState<Video[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");

  useEffect(() => {
    document.title = "Beranda | Videofy";
  }, []);

  const requestedPage = Number(searchParams.get("page"));
  const currentPage =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const updatePage = useCallback(
    (page: number, replace = false) => {
      const params = new URLSearchParams(searchParams.toString());
      if (page === 1) {
        params.delete("page");
      } else {
        params.set("page", page.toString());
      }

      const query = params.toString();
      const url = query ? `${pathname}?${query}` : pathname;
      if (replace) {
        router.replace(url, { scroll: true });
      } else {
        router.push(url, { scroll: true });
      }
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);

    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Fetch API Get All video
  const fetchVideos = useCallback(
    async (pageNum: number, search: string, signal: AbortSignal) => {
      setIsLoading(true);
      try {
        const searchParam = search
          ? `&search=${encodeURIComponent(search)}`
          : "";
        const response = await fetch(
          `${BACKEND_URL}/videos?page=${pageNum}&limit=15${searchParam}`,
          { cache: "no-store", signal },
        );
        if (!response.ok) throw new Error("Gagal mengambil data video");

        const result: { data: Video[]; meta: Meta } = await response.json();
        setTotalPages(result.meta.totalPages);
        if (pageNum > Math.max(result.meta.totalPages, 1)) {
          updatePage(Math.max(result.meta.totalPages, 1), true);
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
          setIsInitialLoading(false);
        }
      }
    },
    [updatePage],
  );

  useEffect(() => {
    const controller = new AbortController();
    const fetchId = window.setTimeout(() => {
      void fetchVideos(currentPage, debouncedQuery, controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(fetchId);
      controller.abort();
    };
  }, [currentPage, debouncedQuery, fetchVideos]);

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
                  setSearchQuery(e.target.value);
                  updatePage(1, true);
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
            {isInitialLoading ? (
              <div className="flex min-h-[80vh] w-full items-center justify-center col-span-full">
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-blue-500" />
              </div>
            ) : videos.length === 0 ? (
              <div className="py-20 text-center text-muted-foreground">
                <p className="text-lg font-medium">
                  {searchQuery
                    ? `Tidak ada video dengan kata kunci "${searchQuery}".`
                    : "Belum ada video yang diunggah."}
                </p>
              </div>
            ) : (
              <>
                {/* Video Grid */}
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={updatePage}
                  disabled={isLoading}
                  className="pb-4"
                />
                <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-5">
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

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-blue-500" />
        </div>
      }
    >
      <HomePageContent />
    </Suspense>
  );
}
