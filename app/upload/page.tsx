import type { Metadata } from "next";
import { getTagsServer } from "@/lib/api/server";
import { TagOption } from "@/lib/types";
import { UploadClientView } from "./UploadClientView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Upload",
};

export default async function UploadPage() {
  let initialTags: TagOption[] = [];

  try {
    initialTags = await getTagsServer({ limit: 20 });
  } catch (error) {
    console.error("Gagal memuat tag awal di server:", error);
  }

  return <UploadClientView initialTags={initialTags} />;
}
