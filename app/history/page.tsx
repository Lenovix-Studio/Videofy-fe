import type { Metadata } from "next";
import { getHistoryServer } from "@/lib/api/server";
import { HistoryGroup, HistoryMeta } from "@/lib/types";
import { HistoryClientView } from "./HistoryClientView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Riwayat",
};

export default async function HistoryPage() {
  let initialHistoryGroups: HistoryGroup[] = [];
  let initialMeta: HistoryMeta | null = null;
  let initialError: string | null = null;

  try {
    const data = await getHistoryServer();
    initialHistoryGroups = data.historyGroups || [];
    initialMeta = data.meta || null;
  } catch (error) {
    initialError =
      error instanceof Error ? error.message : "Gagal mengambil data history";
  }

  return (
    <HistoryClientView
      initialHistoryGroups={initialHistoryGroups}
      initialMeta={initialMeta}
      initialError={initialError}
    />
  );
}
