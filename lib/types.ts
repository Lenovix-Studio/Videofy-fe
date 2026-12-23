// Others
interface VideoTagRelation {
  tag: Tag;
}

// Setting Page
export type TranscodingVideo = {
  id: string;
  title: string;
  fileName: string;
  transcodeStatus: "QUEUED" | "PROCESSING";
};
export const TRANSCODE_PER_PAGE = 5;

// Homepage
export interface Video {
  id: string;
  title: string;
  thumbnailUrl: string;
  videoUrl: string;
  duration: string;
  createdAt: string;
  favorites?: unknown;
  tags?: VideoTagRelation[];
  post: {
    id: string;
    videoCount: number;
    photoCount: number;
  } | null;
}
export interface VideoMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
}
/** @deprecated Gunakan VideoMeta atau HistoryMeta */
export interface Meta extends VideoMeta {
  totalVideos?: number;
  currentPage?: number;
}

// Tags Page
export interface TagItem {
  id: string;
  name: string;
  slug: string;
  count: number;
}

// Upload Page
export interface TagOption {
  id: string;
  name: string;
  slug: string;
  count: number;
}
export type SelectedPhoto = {
  id: string;
  file: File;
  previewUrl: string;
};
export type SelectedVideo = {
  id: string;
  file: File;
  previewUrl: string;
  tags: string[];
};

// Watch Page
export interface Tag {
  id: string;
  name: string;
  slug: string;
}
export interface VideoPhoto {
  id: string;
  title: string;
  photoUrl: string;
  fileName: string;
  mimeType: string;
}
export interface VideoPostSummary {
  id: string;
  videoCount: number;
  photoCount: number;
}
export interface VideoPostVideo {
  id: string;
  title: string;
  thumbnailUrl: string | null;
  duration: number;
  position: number;
}
export interface VideoPost {
  id: string;
  title: string;
  videos: VideoPostVideo[];
  photos: VideoPhoto[];
}
export interface VideoDetail {
  id: string;
  title: string;
  rating: number;
  ratingCount: number;
  description: string | null;
  videoUrl: string;
  thumbnailUrl: string;
  filePath: string;
  thumbnailPath: string;
  fileName: string;
  duration: number;
  size: number;
  mimeType: string;
  uploader: string;
  views: number;
  source: string | null;
  transcodeStatus: string;
  createdAt: string;
  updatedAt: string;
  isFavorite: boolean;
  tags: Tag[];
  post: VideoPost | null;
  photos: VideoPhoto[];
}
export interface RelatedVideo {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  date: string;
}
export interface Comment {
  id: string;
  videoId: string;
  content: string;
  createdAt: string;
}

// History Page
export interface HistoryVideo {
  id: string;
  historyId: string;
  title: string;
  thumbnail: string;
  duration: string;
  watchedAt: string;
  post: VideoPostSummary | null;
}
export interface HistoryGroup {
  group: string;
  videos: HistoryVideo[];
}
export interface HistoryMeta {
  totalVideos: number;
  currentPage: number;
  totalPages: number;
  hasNextPage: boolean;
}

// Tags Page Videos
export interface TagVideoApiItem {
  id: string;
  title: string;
  thumbnailUrl: string;
  duration: number;
  createdAt: string;
  post: VideoPostSummary | null;
}

export interface TagVideoItem {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  date: string;
  post: VideoPostSummary | null;
}

// Favorite Page
export interface VideoFavorite {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  date: string;
  post: VideoPostSummary | null;
}
export interface PaginationMeta {
  totalItems: number;
  itemCount: number;
  itemsPerPage: number;
  totalPages: number;
  currentPage: number;
}

// Playlist Page
export interface PlaylistItem {
  id: string;
  playlistItemId?: string;
  type: "video" | "photo";
  title: string;
  thumbnailUrl: string;
  duration?: string;
  createdAt: string;
}
