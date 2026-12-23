import type { Metadata } from "next";
import { getPlaylistsServer } from "@/lib/api/server";
import { Playlist } from "@/types/playlist";
import { PlaylistClientView } from "./PlaylistClientView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Playlist",
};

export default async function PlaylistsPage() {
  let playlists: Playlist[] = [];

  try {
    playlists = await getPlaylistsServer();
  } catch (err) {
    console.error("Gagal memuat playlists", err);
  }

  return <PlaylistClientView initialPlaylists={playlists} />;
}
