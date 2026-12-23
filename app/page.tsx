import type { Metadata } from "next";
import { getVideosServer } from "@/lib/api/server";
import { Video } from "@/lib/types";
import { HomeClientView } from "./HomeClientView";

export const metadata: Metadata = {
  title: "Beranda",
};

interface HomePageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
  }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const resolvedSearchParams = await searchParams;
  const parsedPage = Number(resolvedSearchParams.page);
  const initialPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const initialSearch = resolvedSearchParams.search?.trim() ?? "";

  let initialVideos: Video[] = [];
  let initialTotalPages = 0;
  let initialError: string | null = null;

  try {
    const result = await getVideosServer({
      page: initialPage,
      limit: 15,
      search: initialSearch,
    });
    initialVideos = result.data;
    initialTotalPages = result.meta.totalPages;
  } catch (error) {
    initialError =
      error instanceof Error ? error.message : "Gagal mengambil data video";
  }

  return (
    <HomeClientView
      initialVideos={initialVideos}
      initialTotalPages={initialTotalPages}
      initialPage={initialPage}
      initialSearch={initialSearch}
      initialError={initialError}
    />
  );
}
