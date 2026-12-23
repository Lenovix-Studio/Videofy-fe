export interface PlaylistItemSummary {
  totalVideos: number;
  totalPhotos: number;
}

export interface Playlist {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  coverUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    items: number;
  };
  items?: Array<{
    id: string;
    videoId?: string | null;
    type: string;
    video?: { thumbnailUrl: string } | null;
    photo?: { photoUrl: string } | null;
  }>;
  stats?: PlaylistItemSummary;
}

export interface PlaylistDetailItemApi {
  id: string;
  type: "video" | "photo";
  videoId?: string | null;
  photoId?: string | null;
  addedAt: string;
  video?: {
    title: string;
    thumbnailUrl: string;
    duration?: number | null;
  } | null;
  photo?: {
    title: string;
    photoUrl: string;
  } | null;
}

export interface PlaylistDetailApi {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  items?: PlaylistDetailItemApi[];
}
