"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Settings,
  Trash2,
  RotateCcw,
  Heart,
  History,
  AlertTriangle,
  Loader2,
  FileVideo,
  RefreshCw,
  Clock3,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Header } from "@/components/header";
import { Sidebar } from "@/components/sidebar";
import { Pagination } from "@/components/Pagination";
import { BACKEND_URL } from "@/lib/constant";
import { TRANSCODE_PER_PAGE, TranscodingVideo } from "@/lib/types";

export default function SettingsPage() {
  const [isResetting, setIsResetting] = useState(false);
  const [isDeletingFavorites, setIsDeletingFavorites] = useState(false);
  const [isDeletingHistory, setIsDeletingHistory] = useState(false);
  const [transcodingVideos, setTranscodingVideos] = useState<
    TranscodingVideo[]
  >([]);
  const [isLoadingTranscodes, setIsLoadingTranscodes] = useState(true);
  const [transcodeError, setTranscodeError] = useState<string | null>(null);
  const [transcodePage, setTranscodePage] = useState(1);

  useEffect(() => {
    document.title = "Pengaturan | Videofy";
  }, []);

  const loadTranscodingVideos = useCallback(async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/videos/transcoding`, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("Gagal memuat daftar konversi video.");
      }

      const videos = (await response.json()) as TranscodingVideo[];
      setTranscodingVideos(videos);
      setTranscodeError(null);
    } catch (error) {
      setTranscodeError(
        error instanceof Error
          ? error.message
          : "Gagal memuat daftar konversi video.",
      );
    } finally {
      setIsLoadingTranscodes(false);
    }
  }, []);

  useEffect(() => {
    const initialLoadId = window.setTimeout(() => {
      void loadTranscodingVideos();
    }, 0);
    const intervalId = window.setInterval(() => {
      void loadTranscodingVideos();
    }, 5000);

    return () => {
      window.clearTimeout(initialLoadId);
      window.clearInterval(intervalId);
    };
  }, [loadTranscodingVideos]);

  const transcodeTotalPages = Math.max(
    1,
    Math.ceil(transcodingVideos.length / TRANSCODE_PER_PAGE),
  );

  useEffect(() => {
    setTranscodePage((prev) => Math.min(prev, transcodeTotalPages));
  }, [transcodeTotalPages]);

  const pagedTranscodingVideos = transcodingVideos.slice(
    (transcodePage - 1) * TRANSCODE_PER_PAGE,
    transcodePage * TRANSCODE_PER_PAGE,
  );

  const handleClearFavorites = async () => {
    try {
      setIsDeletingFavorites(true);
      const res = await fetch(`${BACKEND_URL}/favorites/clear-all`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Gagal menghapus favorit");

      toast.success("Seluruh favorit berhasil dihapus");
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (error) {
      console.error(error);
      toast.error("Terjadi kesalahan saat menghapus favorit");
    } finally {
      setIsDeletingFavorites(false);
    }
  };

  const handleClearHistory = async () => {
    try {
      setIsDeletingHistory(true);
      const res = await fetch(`${BACKEND_URL}/history/clear-all`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Gagal menghapus riwayat");

      toast.success("Seluruh riwayat tontonan berhasil dihapus");
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (error) {
      console.error(error);
      toast.error("Terjadi kesalahan saat menghapus riwayat");
    } finally {
      setIsDeletingHistory(false);
    }
  };

  // Reset API
  const handleResetDatabase = async () => {
    setIsResetting(true);

    try {
      const response = await fetch(`${BACKEND_URL}/system/reset`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Gagal melakukan reset database.");
      }

      localStorage.clear();
      sessionStorage.clear();

      toast.success("Database dan sistem berhasil direset ke kondisi awal!");

      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (error: any) {
      toast.error(error.message || "Terjadi kesalahan saat mereset database.");
    } finally {
      setIsResetting(false);
    }
  };
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header
        center={
          <div className="flex items-center gap-3 ">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-500/10 text-slate-500">
              <Settings className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
            </div>
          </div>
        }
      />
      <Sidebar />

      {/* Main Content Area */}
      <main className="lg:pl-52 pt-20 pb-12 px-4 lg:px-8">
        <div className="mx-auto max-w-4xl space-y-8">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <FileVideo className="h-5 w-5 text-primary" />
                      Video yang sedang dikonversi
                    </CardTitle>
                    <CardDescription>
                      Status diperbarui otomatis setiap beberapa detik.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => void loadTranscodingVideos()}
                    aria-label="Muat ulang status konversi"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {isLoadingTranscodes ? (
                  <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memuat status konversi...
                  </div>
                ) : transcodeError ? (
                  <div
                    className="flex flex-col items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between"
                    role="alert"
                  >
                    <p className="text-sm text-destructive">{transcodeError}</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void loadTranscodingVideos()}
                    >
                      Coba lagi
                    </Button>
                  </div>
                ) : transcodingVideos.length === 0 ? (
                  <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                    Tidak ada video yang sedang menunggu atau menjalani
                    konversi.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div
                      className="divide-y rounded-lg border"
                      aria-live="polite"
                    >
                      {pagedTranscodingVideos.map((video) => (
                        <div
                          key={video.id}
                          className="flex items-center justify-between gap-4 p-3 sm:p-4"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <FileVideo className="h-4 w-4 shrink-0 text-muted-foreground" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {video.title}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {video.fileName}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                            {video.transcodeStatus === "PROCESSING" ? (
                              <Loader2 className="h-4 w-4 animate-spin text-primary" />
                            ) : (
                              <Clock3 className="h-4 w-4 text-amber-500" />
                            )}
                            <span>
                              {video.transcodeStatus === "PROCESSING"
                                ? "Sedang dikonversi"
                                : "Menunggu giliran"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <Pagination
                      currentPage={transcodePage}
                      totalPages={transcodeTotalPages}
                      onPageChange={setTranscodePage}
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Card Hapus Data Spesifik */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Trash2 className="h-5 w-5 text-muted-foreground" />
                  Pembersihan Data Pengguna
                </CardTitle>
                <CardDescription>
                  Hapus data aktivitas tertentu tanpa mempengaruhi akun atau
                  data lainnya.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Option: Clear Favorites */}
                <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold flex items-center gap-2">
                      <Heart className="h-4 w-4 text-rose-500" /> Hapus Semua
                      Favorit
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Menghapus seluruh video yang telah kamu tandai sebagai
                      favorit.
                    </p>
                  </div>

                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2 shrink-0"
                          disabled={isDeletingFavorites}
                        >
                          <Trash2 className="h-4 w-4" /> Hapus
                        </Button>
                      }
                    />
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Hapus Semua Favorit?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Tindakan ini akan mengosongkan seluruh daftar video
                          favorit kamu. Tindakan ini tidak dapat dibatalkan.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={handleClearFavorites}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Hapus Favorit
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>

                {/* Option: Clear History */}
                <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold flex items-center gap-2">
                      <History className="h-4 w-4 text-blue-500" /> Hapus
                      Riwayat Tontonan
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Menghapus seluruh riwayat video yang pernah kamu tonton.
                    </p>
                  </div>

                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2 shrink-0"
                          disabled={isDeletingHistory}
                        >
                          <Trash2 className="h-4 w-4" /> Hapus
                        </Button>
                      }
                    />
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Hapus Riwayat Tontonan?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Seluruh catatan riwayat tontonan kamu akan
                          dibersihkan. Tindakan ini tidak dapat dibatalkan.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={handleClearHistory}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Hapus Riwayat
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>

            {/* Danger Zone: Reset Database */}
            <Card className="border-destructive/40 bg-destructive/5">
              <CardHeader>
                <CardTitle className="text-lg text-destructive flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" /> Danger Zone: Reset
                  Database
                </CardTitle>
                <CardDescription>
                  Kembalikan seluruh data aplikasi ke kondisi awal (default).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-destructive/20 bg-background p-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-destructive">
                      Reset Semua Data & Database Lokal
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Aksi ini akan menghapus seluruh data favorit, riwayat,
                      preferensi, serta cache lokal secara permanen.
                    </p>
                  </div>

                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <Button
                          variant="destructive"
                          size="sm"
                          className="gap-2 shrink-0"
                          disabled={isResetting}
                        />
                      }
                    >
                      {isResetting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RotateCcw className="h-4 w-4" />
                      )}
                      {isResetting ? "Mereset..." : "Reset Database"}
                    </AlertDialogTrigger>

                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle className="text-destructive flex items-center gap-2">
                          <AlertTriangle className="h-5 w-5" /> Konfirmasi Reset
                          Database
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Apakah kamu yakin ingin mereset seluruh database dan
                          cache lokal? Seluruh data yang tersimpan akan hilang
                          secara permanen dan tindakan ini tidak dapat
                          dibatalkan.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={isResetting}>
                          Batal
                        </AlertDialogCancel>
                        <AlertDialogAction
                          onClick={handleResetDatabase}
                          disabled={isResetting}
                          className="bg-destructive text-accent hover:bg-destructive/90 gap-2"
                        >
                          {isResetting && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          Ya, Reset Sekarang
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
