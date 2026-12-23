import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTagsServer, getVideoByIdServer } from "@/lib/api/server";
import { TagOption } from "@/lib/types";
import { EditVideoClientView } from "./EditVideoClientView";

interface EditVideoPageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata({
  params,
}: EditVideoPageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const video = await getVideoByIdServer(id);
    if (video?.title) {
      return { title: `Edit: ${video.title}` };
    }
  } catch {
    // Fallback title
  }

  return { title: "Edit Video" };
}

export default async function EditVideoPage({ params }: EditVideoPageProps) {
  const { id } = await params;

  const [video, initialTags] = await Promise.all([
    getVideoByIdServer(id),
    getTagsServer({ limit: 20 }).catch((): TagOption[] => []),
  ]);

  if (!video) {
    notFound();
  }

  return (
    <EditVideoClientView
      videoId={id}
      initialVideo={video}
      initialTags={initialTags}
    />
  );
}
