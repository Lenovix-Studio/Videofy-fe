"use client";

import { PUBLIC_API_URL } from "@/lib/constant";
import {
  HistoryGroup,
  HistoryMeta,
  PaginationMeta,
  TagItem,
  TagVideoApiItem,
  TranscodingVideo,
  Video,
  VideoDetail,
  VideoMeta,
} from "@/lib/types";
import { Playlist } from "@/types/playlist";
import { buildQueryString, parseErrorMessage, requestJson } from "./http";

export function clientFetch<T>(
  path: string,
  options: RequestInit & { fallbackError?: string } = {},
): Promise<T> {
  return requestJson<T>(PUBLIC_API_URL, path, options);
}

export interface VideoListResponse {
  data: Video[];
  meta: VideoMeta;
}

export interface FavoriteApiItem {
  id: string;
  title: string;
  thumbnail: string;
  duration: number;
  date: string;
  post: Video["post"];
}

export interface FavoriteListResponse {
  data: FavoriteApiItem[];
  meta: PaginationMeta;
}

export interface HistoryResponse {
  historyGroups: HistoryGroup[];
  meta: HistoryMeta | null;
}

export interface TagVideosResponse {
  data: TagVideoApiItem[];
  meta: VideoMeta;
}

export interface UploadWithProgressOptions {
  method: "POST" | "PUT";
  path: string;
  formData: FormData;
  onProgress?: (percent: number) => void;
}

function uploadWithProgress<T = unknown>({
  method,
  path,
  formData,
  onProgress,
}: UploadWithProgressOptions): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    });

    xhr.onreadystatechange = () => {
      if (xhr.readyState !== XMLHttpRequest.DONE) return;

      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(
            xhr.responseText ? (JSON.parse(xhr.responseText) as T) : ({} as T),
          );
        } catch {
          resolve({} as T);
        }
        return;
      }

      let errorMsg = "Gagal mengunggah video.";
      try {
        const res = JSON.parse(xhr.responseText) as {
          message?: string | string[];
        };
        if (Array.isArray(res.message)) {
          errorMsg = res.message.join(", ") || errorMsg;
        } else if (res.message) {
          errorMsg = res.message;
        }
      } catch {
        // Ignore non-JSON error body
      }
      reject(new Error(errorMsg));
    };

    xhr.onerror = () => {
      reject(new Error("Terjadi kesalahan jaringan atau server."));
    };

    xhr.open(method, `${PUBLIC_API_URL}${normalizedPath}`);
    xhr.send(formData);
  });
}

// Videos
export function getVideosClient(
  params: { page?: number; limit?: number; search?: string },
  signal?: AbortSignal,
): Promise<VideoListResponse> {
  const query = buildQueryString({
    page: params.page ?? 1,
    limit: params.limit ?? 15,
    search: params.search?.trim() || undefined,
  });

  return clientFetch<VideoListResponse>(`/videos${query}`, {
    cache: "no-store",
    signal,
    fallbackError: "Gagal mengambil data video",
  });
}

export function getVideoByIdClient(id: string): Promise<VideoDetail> {
  return clientFetch<VideoDetail>(`/videos/${id}`, {
    cache: "no-store",
    fallbackError: "Gagal memuat detail video",
  });
}

export function getVideoStatusClient(
  id: string,
): Promise<{ transcodeStatus: string }> {
  return clientFetch<{ transcodeStatus: string }>(`/videos/${id}/status`, {
    cache: "no-store",
    fallbackError: "Gagal memuat status video",
  });
}

export function getRandomVideoClient(): Promise<{ id?: string }> {
  return clientFetch<{ id?: string }>("/videos/random", {
    cache: "no-store",
    fallbackError: "Gagal mengambil video acak",
  });
}

export function getTranscodingVideosClient(): Promise<TranscodingVideo[]> {
  return clientFetch<TranscodingVideo[]>("/videos/transcoding", {
    cache: "no-store",
    fallbackError: "Gagal memuat daftar konversi video.",
  });
}

export function deleteVideoClient(id: string): Promise<void> {
  return fetch(`${PUBLIC_API_URL}/videos/${id}`, { method: "DELETE" }).then(
    async (res) => {
      if (!res.ok) {
        throw new Error(await parseErrorMessage(res, "Gagal menghapus video."));
      }
    },
  );
}

export function rateVideoClient(
  id: string,
  rating: number,
): Promise<{ rating: number; ratingCount: number }> {
  return clientFetch<{ rating: number; ratingCount: number }>(
    `/videos/${id}/rating`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating }),
      fallbackError: "Gagal menyimpan rating.",
    },
  );
}

export function getVideoDownloadUrl(id: string): string {
  return `${PUBLIC_API_URL}/videos/${id}/download`;
}

export function uploadVideoWithProgress<T = { id?: string }>(
  formData: FormData,
  onProgress?: (percent: number) => void,
): Promise<T> {
  return uploadWithProgress<T>({
    method: "POST",
    path: "/videos/upload",
    formData,
    onProgress,
  });
}

export function updateVideoWithProgress<T = unknown>(
  videoId: string,
  formData: FormData,
  onProgress?: (percent: number) => void,
): Promise<T> {
  return uploadWithProgress<T>({
    method: "PUT",
    path: `/videos/${videoId}`,
    formData,
    onProgress,
  });
}

export function uploadPhotoClient(formData: FormData): Promise<{
  id: string;
  title: string;
  photoUrl: string;
}> {
  return clientFetch<{ id: string; title: string; photoUrl: string }>(
    "/videos/upload-photo",
    {
      method: "POST",
      body: formData,
      fallbackError: "Gagal mengupload foto",
    },
  );
}

// Favorites
export function getFavoritesClient(
  params: { page?: number; limit?: number; search?: string },
  signal?: AbortSignal,
): Promise<FavoriteListResponse> {
  const query = buildQueryString({
    page: params.page ?? 1,
    limit: params.limit ?? 12,
    search: params.search?.trim() || undefined,
  });

  return clientFetch<FavoriteListResponse>(`/favorites${query}`, {
    cache: "no-store",
    signal,
    fallbackError: "Gagal memuat data favorit",
  });
}

export function toggleFavoriteClient(
  videoId: string,
): Promise<{ isFavorite: boolean }> {
  return clientFetch<{ isFavorite: boolean }>(
    `/favorites/${videoId}/favorite`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      fallbackError: "Gagal mengubah status favorit",
    },
  );
}

export async function clearAllFavoritesClient(): Promise<void> {
  const res = await fetch(`${PUBLIC_API_URL}/favorites/clear-all`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal menghapus favorit"));
  }
}

// History
export function getHistoryClient(): Promise<HistoryResponse> {
  return clientFetch<HistoryResponse>("/history", {
    cache: "no-store",
    fallbackError: "Gagal mengambil data history",
  });
}

export async function deleteHistoryItemClient(videoId: string): Promise<void> {
  const res = await fetch(`${PUBLIC_API_URL}/history/video/${videoId}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal menghapus riwayat"));
  }
}

export function getHistoryPositionClient(
  videoId: string,
  signal?: AbortSignal,
): Promise<{ position: number }> {
  return clientFetch<{ position: number }>(
    `/history/video/${videoId}/position`,
    {
      signal,
      fallbackError: "Riwayat video gagal dimuat",
    },
  );
}

export function saveHistoryPositionClient(
  videoId: string,
  position: number,
  options?: { keepalive?: boolean },
): Promise<Response> {
  return fetch(`${PUBLIC_API_URL}/history/video/${videoId}/position`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ position }),
    keepalive: options?.keepalive,
  });
}

export async function clearAllHistoryClient(): Promise<void> {
  const res = await fetch(`${PUBLIC_API_URL}/history/clear-all`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal menghapus riwayat"));
  }
}

// Tags
export function getTagsClient(
  params: { limit?: number; search?: string } = {},
  signal?: AbortSignal,
): Promise<TagItem[]> {
  const query = buildQueryString({
    limit: params.limit ?? 20,
    search: params.search?.trim() || undefined,
  });

  return clientFetch<TagItem[]>(`/tags${query}`, {
    signal,
    fallbackError: "Gagal mengambil data tag dari server",
  });
}

export function getTagVideosClient(
  params: { tagId?: string | null; page?: number; limit?: number },
  signal?: AbortSignal,
): Promise<TagVideosResponse> {
  const query = buildQueryString({
    tagId: params.tagId && params.tagId !== "all" ? params.tagId : undefined,
    page: params.page ?? 1,
    limit: params.limit ?? 8,
  });

  return clientFetch<TagVideosResponse>(`/tags/videos${query}`, {
    signal,
    fallbackError: "Gagal mengambil data video",
  });
}

// Playlists
export function createPlaylistClient(payload: {
  title: string;
  description: string;
  coverUrl: string | null;
}): Promise<Playlist> {
  return clientFetch<Playlist>("/playlists", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    fallbackError: "Gagal membuat playlist",
  });
}

export async function deletePlaylistClient(id: string): Promise<void> {
  const res = await fetch(`${PUBLIC_API_URL}/playlists/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal menghapus playlist"));
  }
}

export async function addPlaylistItemClient(
  playlistId: string,
  payload: { type: "video" | "photo"; videoId?: string; photoId?: string },
): Promise<{ id?: string }> {
  return clientFetch<{ id?: string }>(`/playlists/${playlistId}/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    fallbackError: "Gagal menambahkan item ke playlist",
  });
}

export async function deletePlaylistItemClient(
  playlistId: string,
  playlistItemId: string,
): Promise<void> {
  const res = await fetch(
    `${PUBLIC_API_URL}/playlists/${playlistId}/items/${playlistItemId}`,
    { method: "DELETE" },
  );
  if (!res.ok) {
    throw new Error(
      await parseErrorMessage(res, "Gagal menghapus item dari playlist"),
    );
  }
}

// System
export async function resetSystemClient(): Promise<void> {
  const res = await fetch(`${PUBLIC_API_URL}/system/reset`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    throw new Error(
      await parseErrorMessage(res, "Gagal melakukan reset database."),
    );
  }
}
