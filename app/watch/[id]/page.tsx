import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPlaylistBySlugServer,
  getPlaylistsServer,
  getRelatedVideosServer,
  getVideoByIdServer,
} from "@/lib/api/server";
import { WatchClientView } from "./WatchClientView";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    list?: string;
  }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const video = await getVideoByIdServer(id);
    if (video?.title) {
      return { title: video.title };
    }
  } catch {
    // Fallback title
  }

  return { title: "Watch" };
}

export default async function WatchPage({ params, searchParams }: PageProps) {
  const [{ id: videoId }, { list: listId }] = await Promise.all([
    params,
    searchParams,
  ]);

  const [currentVideo, relatedVideos, userPlaylists, playlistQueue] =
    await Promise.all([
      getVideoByIdServer(videoId),
      getRelatedVideosServer(videoId).catch(() => []),
      getPlaylistsServer().catch(() => []),
      listId
        ? getPlaylistBySlugServer(listId).catch(() => null)
        : Promise.resolve(null),
    ]);

  if (!currentVideo) {
    notFound();
  }

  return (
    <WatchClientView
      key={videoId}
      videoId={videoId}
      listId={listId}
      initialVideo={currentVideo}
      initialRelatedVideos={relatedVideos}
      userPlaylists={userPlaylists}
      playlistQueue={playlistQueue}
    />
  );
}
