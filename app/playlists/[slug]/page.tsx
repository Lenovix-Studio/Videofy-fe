import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPlaylistBySlugServer } from "@/lib/api/server";
import { PlaylistDetailClientView } from "./PlaylistDetailClientView";
import { PlaylistItem } from "@/lib/types";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const playlist = await getPlaylistBySlugServer(slug);
    if (playlist?.title) {
      return { title: playlist.title };
    }
  } catch {
    // Fallback title
  }

  return { title: "Playlist" };
}

export default async function PlaylistDetailPage({ params }: PageProps) {
  const { slug } = await params;

  const playlist = await getPlaylistBySlugServer(slug);
  if (!playlist) {
    notFound();
  }

  const items: PlaylistItem[] = (playlist.items ?? []).map((item) => ({
    id:
      item.type === "video"
        ? (item.videoId ?? item.id)
        : (item.photoId ?? item.id),
    type: item.type,
    title:
      (item.type === "video" ? item.video?.title : item.photo?.title) ?? "",
    thumbnailUrl:
      (item.type === "video"
        ? item.video?.thumbnailUrl
        : item.photo?.photoUrl) ?? "",
    duration: item.type === "video" ? "10:00" : undefined,
    createdAt: new Date(item.addedAt).toISOString().split("T")[0],
    playlistItemId: item.id,
  }));

  return (
    <PlaylistDetailClientView
      slug={slug}
      playlistId={playlist.id}
      playlistTitle={playlist.title}
      initialItems={items}
    />
  );
}
