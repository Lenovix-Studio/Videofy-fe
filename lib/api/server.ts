import { PUBLIC_API_URL } from "@/lib/constant";
import {
  HistoryGroup,
  HistoryMeta,
  PaginationMeta,
  RelatedVideo,
  TagItem,
  TagVideoApiItem,
  TranscodingVideo,
  Video,
  VideoDetail,
  VideoMeta,
} from "@/lib/types";
import { Playlist, PlaylistDetailApi } from "@/types/playlist";
import { ApiError, buildQueryString, requestJson } from "./http";

if (typeof window !== "undefined") {
  throw new Error(
    "lib/api/server.ts hanya boleh diimpor dari Server Component atau server runtime.",
  );
}

export const SERVER_API_URL = process.env.INTERNAL_API_URL || PUBLIC_API_URL;

export function serverFetch<T>(
  path: string,
  options: RequestInit & { fallbackError?: string } = {},
): Promise<T> {
  return requestJson<T>(SERVER_API_URL, path, {
    cache: "no-store",
    ...options,
  });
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

export async function getVideosServer(params: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<VideoListResponse> {
  const query = buildQueryString({
    page: params.page ?? 1,
    limit: params.limit ?? 15,
    search: params.search?.trim() || undefined,
  });

  return serverFetch<VideoListResponse>(`/videos${query}`, {
    fallbackError: "Gagal mengambil data video",
  });
}

export async function getVideoByIdServer(
  id: string,
): Promise<VideoDetail | null> {
  try {
    return await serverFetch<VideoDetail>(`/videos/${id}`, {
      fallbackError: "Gagal mengambil detail video",
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getRelatedVideosServer(
  id: string,
): Promise<RelatedVideo[]> {
  return serverFetch<RelatedVideo[]>(`/videos/${id}/related`, {
    fallbackError: "Gagal mengambil video terkait",
  });
}

export async function getTranscodingVideosServer(): Promise<
  TranscodingVideo[]
> {
  return serverFetch<TranscodingVideo[]>("/videos/transcoding", {
    fallbackError: "Gagal memuat daftar konversi video.",
  });
}

export async function getFavoritesServer(params: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<FavoriteListResponse> {
  const query = buildQueryString({
    page: params.page ?? 1,
    limit: params.limit ?? 12,
    search: params.search?.trim() || undefined,
  });

  return serverFetch<FavoriteListResponse>(`/favorites${query}`, {
    fallbackError: "Gagal memuat data favorit",
  });
}

export async function getHistoryServer(): Promise<HistoryResponse> {
  return serverFetch<HistoryResponse>("/history", {
    fallbackError: "Gagal mengambil data history",
  });
}

export async function getTagsServer(
  params: {
    limit?: number;
    search?: string;
  } = {},
): Promise<TagItem[]> {
  const query = buildQueryString({
    limit: params.limit ?? 20,
    search: params.search?.trim() || undefined,
  });

  return serverFetch<TagItem[]>(`/tags${query}`, {
    fallbackError: "Gagal mengambil data tag dari server",
  });
}

export async function getTagVideosServer(params: {
  tagId?: string | null;
  page?: number;
  limit?: number;
}): Promise<TagVideosResponse> {
  const query = buildQueryString({
    tagId: params.tagId && params.tagId !== "all" ? params.tagId : undefined,
    page: params.page ?? 1,
    limit: params.limit ?? 8,
  });

  return serverFetch<TagVideosResponse>(`/tags/videos${query}`, {
    fallbackError: "Gagal mengambil data video",
  });
}

export async function getPlaylistsServer(): Promise<Playlist[]> {
  const playlists = await serverFetch<Playlist[]>("/playlists", {
    fallbackError: "Gagal memuat playlists",
  });

  return playlists.map((playlist) => ({
    ...playlist,
    stats: {
      totalVideos: playlist._count?.items ?? 0,
      totalPhotos: 0,
    },
  }));
}

export async function getPlaylistBySlugServer(
  slug: string,
): Promise<PlaylistDetailApi | null> {
  try {
    return await serverFetch<PlaylistDetailApi>(`/playlists/${slug}`, {
      fallbackError: "Gagal memuat detail playlist",
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}
