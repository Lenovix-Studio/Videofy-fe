import type { Metadata } from "next";
import { getFavoritesServer } from "@/lib/api/server";
import { getMediaUrl } from "@/lib/helper";
import { PaginationMeta, VideoFavorite } from "@/lib/types";
import { FavoritesClientView } from "./FavoritesClientView";

export const metadata: Metadata = {
  title: "Favorit",
};

interface FavoritesPageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
  }>;
}

export default async function FavoritesPage({
  searchParams,
}: FavoritesPageProps) {
  const resolvedSearchParams = await searchParams;
  const parsedPage = Number(resolvedSearchParams.page);
  const initialPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const initialSearch = resolvedSearchParams.search?.trim() ?? "";

  let initialVideos: VideoFavorite[] = [];
  let initialMeta: PaginationMeta | null = null;
  let initialError: string | null = null;

  try {
    const result = await getFavoritesServer({
      page: initialPage,
      limit: 12,
      search: initialSearch,
    });
    initialVideos = result.data.map((video) => ({
      id: video.id,
      title: video.title,
      thumbnail: getMediaUrl(video.thumbnail),
      duration: `${Math.floor(video.duration / 60)}:${String(video.duration % 60).padStart(2, "0")}`,
      date: video.date,
      post: video.post ?? null,
    }));
    initialMeta = result.meta;
  } catch (error) {
    initialError =
      error instanceof Error ? error.message : "Gagal memuat data favorit";
  }

  return (
    <FavoritesClientView
      initialVideos={initialVideos}
      initialMeta={initialMeta}
      initialPage={initialPage}
      initialSearch={initialSearch}
      initialError={initialError}
    />
  );
}
