import Link from 'next/link';
import { CategoryLabel } from '@/components/content/ColumnListParts';
import { getVideoThumbnail, type Video } from '@/domain/video/types';
import { normalizeVideoTopic, VIDEO_TOPIC_LABELS } from '@/domain/video/videoList';
import { cn } from '@/lib/cn';

function PlayMark({ size }: { size: 'sm' | 'lg' }) {
  return (
    <span
      className={cn(
        'absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white',
        size === 'lg' ? 'h-12 w-12' : 'h-7 w-7',
      )}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" fill="currentColor" className={size === 'lg' ? 'ml-1 h-5 w-5' : 'ml-0.5 h-3 w-3'}>
        <path d="M7 4.5v15l12-7.5z" />
      </svg>
    </span>
  );
}

export function VideoThumb({ video, size, className }: { video: Video; size: 'sm' | 'lg'; className?: string }) {
  return (
    <span className={cn('relative block overflow-hidden bg-[#07251F]', className)}>
      <img src={getVideoThumbnail(video)} alt="" loading="lazy" className="h-full w-full object-cover" />
      <PlayMark size={size} />
    </span>
  );
}

export function VideoTopicLabel({ video, className }: { video: Video; className?: string }) {
  const topic = normalizeVideoTopic(video.topic);
  if (!topic) return null;
  return <CategoryLabel category={VIDEO_TOPIC_LABELS[topic]} className={className} />;
}

export function VideoPinnedCard({ video }: { video: Video }) {
  return (
    <Link
      href={`/videos/${video.id}`}
      className="flex overflow-hidden rounded-[20px] bg-[#0B3B36] text-white shadow-[0_18px_36px_-24px_rgba(7,37,31,.8)]"
    >
      <VideoThumb video={video} size="sm" className="w-[38%] shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col justify-center px-4 py-4">
        <span className="text-[12px] font-bold text-[#F0C778]">확진 직후라면 이 영상부터</span>
        <span className="mt-1 line-clamp-3 break-keep text-[15px] font-bold leading-[1.4] [overflow-wrap:anywhere]">
          {video.title}
        </span>
      </span>
    </Link>
  );
}

export function VideoFeaturedCard({ video }: { video: Video }) {
  return (
    <Link href={`/videos/${video.id}`} className="hf-card block overflow-hidden">
      <VideoThumb video={video} size="lg" className="aspect-video w-full" />
      <span className="block px-4 pb-4 pt-3.5">
        <VideoTopicLabel video={video} className="mb-2" />
        <span className="block break-keep text-[16.5px] font-bold leading-[1.4] text-[#1E2621] [overflow-wrap:anywhere]">
          {video.title}
        </span>
      </span>
    </Link>
  );
}

export function VideoRow({ video }: { video: Video }) {
  return (
    <li className="border-t border-[#F2ECE1] first:border-t-0">
      <Link
        href={`/videos/${video.id}`}
        className="flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-[#FBF7EE]"
      >
        <VideoThumb video={video} size="sm" className="aspect-video w-[120px] shrink-0 rounded-[10px]" />
        <span className="min-w-0 flex-1">
          <VideoTopicLabel video={video} className="mb-1.5" />
          <span className="line-clamp-2 break-keep text-[14px] font-semibold leading-[1.45] text-[#1E2621] [overflow-wrap:anywhere]">
            {video.title}
          </span>
        </span>
      </Link>
    </li>
  );
}
