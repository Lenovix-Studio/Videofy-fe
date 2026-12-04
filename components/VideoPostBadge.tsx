type VideoPostBadgeProps = {
  post: {
    videoCount: number;
    photoCount: number;
  } | null;
};

export function VideoPostBadge({ post }: VideoPostBadgeProps) {
  if (!post || (post.videoCount <= 1 && post.photoCount === 0)) {
    return null;
  }

  const mediaCounts = [
    post.videoCount > 1 ? `${post.videoCount} video` : null,
    post.photoCount > 0 ? `${post.photoCount} foto` : null,
  ].filter(Boolean);

  return (
    <span className="inline-flex rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
      Satu post · {mediaCounts.join(" · ")}
    </span>
  );
}
