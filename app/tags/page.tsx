import type { Metadata } from "next";
import { getTagsServer, getTagVideosServer } from "@/lib/api/server";
import { getMediaUrl } from "@/lib/helper";
import { TagItem, TagVideoItem } from "@/lib/types";
import { TagsClientView } from "./TagsClientView";

export const metadata: Metadata = {
  title: "Tag",
};

interface TagsPageProps {
  searchParams: Promise<{
    tagId?: string;
    search?: string;
  }>;
}

export default async function TagsPage({ searchParams }: TagsPageProps) {
  const resolvedSearchParams = await searchParams;
  const initialSelectedTag = resolvedSearchParams.tagId || null;
  const initialSearch = resolvedSearchParams.search?.trim() ?? "";

  let initialTags: TagItem[] = [];
  let initialVideos: TagVideoItem[] = [];
  let initialHasMore = false;
  let initialError: string | null = null;

  try {
    const [tags, videosResult] = await Promise.all([
      getTagsServer({ limit: 20, search: initialSearch }),
      getTagVideosServer({
        tagId: initialSelectedTag,
        page: 1,
        limit: 8,
      }),
    ]);

    initialTags = tags;
    initialVideos = videosResult.data.map((video) => ({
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
    initialHasMore = 1 < videosResult.meta.totalPages;
  } catch (error) {
    initialError =
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat memuat data tag.";
  }

  return (
    <TagsClientView
      initialTags={initialTags}
      initialVideos={initialVideos}
      initialHasMore={initialHasMore}
      initialSelectedTag={initialSelectedTag}
      initialSearch={initialSearch}
      initialError={initialError}
    />
  );
}
