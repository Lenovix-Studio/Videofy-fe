"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/header";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Header />

      <main className="flex flex-1 items-center justify-center p-6 pt-24 md:p-10">
        <div className="mx-auto flex max-w-md flex-col items-center text-center">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive shadow-sm">
            <AlertTriangle className="h-8 w-8" />
          </div>

          <h2 className="text-xl font-bold tracking-tight md:text-2xl">
            Terjadi Kesalahan
          </h2>

          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            {error.message ||
              "Gagal memuat halaman dari server. Pastikan backend berjalan dan coba lagi."}
          </p>

          <div className="mt-6 flex items-center gap-3">
            <Button onClick={reset} className="gap-2 rounded-full">
              <RotateCcw className="h-4 w-4" />
              Coba Lagi
            </Button>
            <Button
              variant="outline"
              className="gap-2 rounded-full"
              nativeButton={false}
              render={
                <Link href="/">
                  <Home className="h-4 w-4" />
                  Beranda
                </Link>
              }
            />
          </div>
        </div>
      </main>
    </div>
  );
}
