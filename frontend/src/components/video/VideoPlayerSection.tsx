type VideoPlayerSectionProps = {
  youtubeVideoId: string;
  title: string;
};

export function VideoPlayerSection({ youtubeVideoId, title }: VideoPlayerSectionProps) {
  const embedSrc = `https://www.youtube-nocookie.com/embed/${youtubeVideoId}`;

  return (
    <div className="overflow-hidden rounded-hf-l bg-black">
      <iframe
        src={embedSrc}
        title={title}
        className="aspect-video w-full"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    </div>
  );
}
