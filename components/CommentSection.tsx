"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatRelativeTime } from "@/lib/helper";
import { BACKEND_URL } from "@/lib/constant";
import { Comment } from "@/lib/types";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Trash2, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface CommentSectionProps {
  videoId: string;
}

export function CommentSection({ videoId }: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState<Comment | null>(null);

  const handleSubmit = async () => {
    if (!newComment.trim()) {
      toast.error("Komentar tidak boleh kosong");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/comments/videos/${videoId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newComment }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Gagal menambah komentar");
      }
      setNewComment("");
      toast.success("Komentar ditambahkan");
      fetchComments(1);
    } catch (error: any) {
      toast.error(error.message || "Gagal menambah komentar");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchComments = async (page: number) => {
    setIsFetching(true);
    try {
      const res = await fetch(
        `${BACKEND_URL}/comments/videos/${videoId}?page=${page}&limit=20`,
      );
      if (!res.ok) throw new Error("Gagal mengambil komentar");
      const data = await res.json();
      setComments(data);
    } catch (error: any) {
      toast.error(error.message || "Gagal mengambil komentar");
    } finally {
      setIsFetching(false);
    }
  };

  const handleDelete = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/comments/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Gagal menghapus komentar");
      }
      toast.success("Komentar dihapus");
      setCommentToDelete(null);
      fetchComments(1);
    } catch (error: any) {
      toast.error(error.message || "Gagal menghapus komentar");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchComments(1);
  }, [videoId]);

  return (
    <Card className="mt-4 rounded-xl bg-muted/40 dark:bg-muted/20 transition-all duration-200 border-none shadow-none overflow-hidden">
      <CardContent className="p-4 space-y-4">
        <h3 className="text-base font-semibold tracking-tight">Komentar</h3>
        <Separator className="my-2" />

        {/* Form Tambah Komentar */}
        <div className="space-y-2">
          <Textarea
            placeholder="Tulis komentar Anda..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="w-full resize-none bg-background/60 dark:bg-background/30"
            rows={3}
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              className="gap-1.5 font-medium"
              onClick={handleSubmit}
              disabled={isLoading || !newComment.trim()}
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Kirim</span>
            </Button>
          </div>
        </div>

        {/* Daftar Komentar */}
        {isFetching && comments.length === 0 ? (
          <div className="text-center text-sm text-muted-foreground py-8">
            Memuat komentar...
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center text-sm text-muted-foreground py-8">
            Belum ada komentar. Jadilah yang pertama berkomentar!
          </div>
        ) : (
          <div className="space-y-4">
            {comments.map((comment) => (
              <div
                key={comment.id}
                className="group relative flex flex-col gap-1 rounded-lg p-3 bg-background/60 dark:bg-background/30"
              >
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{formatRelativeTime(comment.createdAt)}</span>
                </div>
                <p className="text-sm leading-relaxed">{comment.content}</p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 h-6 w-6 text-muted-foreground hover:text-destructive"
                  onClick={() => setCommentToDelete(comment)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Dialog Hapus Komentar */}
        <AlertDialog
          open={!!commentToDelete}
          onOpenChange={() => setCommentToDelete(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus Komentar Ini?</AlertDialogTitle>
              <AlertDialogDescription>
                Tindakan ini tidak dapat dibatalkan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  commentToDelete && handleDelete(commentToDelete.id)
                }
                className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              >
                Hapus
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
