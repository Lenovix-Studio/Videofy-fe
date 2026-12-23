import type { Metadata } from "next";
import { getTranscodingVideosServer } from "@/lib/api/server";
import { TranscodingVideo } from "@/lib/types";
import { SettingsClientView } from "./SettingsClientView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pengaturan",
};

export default async function SettingsPage() {
  let initialTranscodingVideos: TranscodingVideo[] = [];
  let initialTranscodeError: string | null = null;

  try {
    initialTranscodingVideos = await getTranscodingVideosServer();
  } catch (error) {
    initialTranscodeError =
      error instanceof Error
        ? error.message
        : "Gagal memuat daftar konversi video.";
  }

  return (
    <SettingsClientView
      initialTranscodingVideos={initialTranscodingVideos}
      initialTranscodeError={initialTranscodeError}
    />
  );
}
