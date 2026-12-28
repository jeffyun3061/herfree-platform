import Link from 'next/link';
import { PhraseTitle } from '@/components/ui/PhraseTitle';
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

function topicLabel(video: Video): string | null {
  const topic = normalizeVideoTopic(video.topic);
  return topic ? VIDEO_TOPIC_LABELS[topic] : null;
}

export function VideoTopicLabel({ video, className }: { video: Video; className?: string }) {
  const label = topicLabel(video);
  if (!label) return null;
  return <span className={cn('block text-[12px] font-bold leading-[1.4] text-[#8A6B2A]', className)}>{label}</span>;
}

export function VideoPinnedCard({ video }: { video: Video }) {
  return (
    <Link
      href={`/videos/${video.id}`}
      className="group flex overflow-hidden hf-lift rounded-hf-l bg-[#0B3B36] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <VideoThumb video={video} size="sm" className="w-[38%] shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col justify-center px-4 py-5">
        <span className="text-[12px] font-bold text-[#F0C778]">확진 직후라면 이 영상부터</span>
        <span className="mt-1.5 line-clamp-3 break-keep text-[16px] font-bold leading-[1.45] underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">
          <PhraseTitle title={video.title} />
        </span>
      </span>
    </Link>
  );
}

/** 추천 영상. 유튜브 썸네일엔 이미 글자가 있어 제목은 사진 아래에 둔다. */
export function VideoFeaturedCard({ video }: { video: Video }) {
  return (
    <Link href={`/videos/${video.id}`} className="group block rounded-hf-l focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <VideoThumb video={video} size="lg" className="hf-lift aspect-video w-full rounded-hf-l" />
      <span className="block pt-3.5">
        <VideoTopicLabel video={video} className="mb-1" />
        <span className="block break-keep text-[20px] font-bold leading-[1.45] tracking-[-0.01em] text-[#1E2621] decoration-1 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">
          <PhraseTitle title={video.title} />
        </span>
      </span>
    </Link>
  );
}

export function VideoRow({ video }: { video: Video }) {
  return (
    <li className="border-b border-[#E2DACB]">
      <Link href={`/videos/${video.id}`} className="group flex items-center gap-4 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary lg:gap-6">
        <VideoThumb video={video} size="sm" className="hf-lift-s aspect-video w-[136px] shrink-0 rounded-hf-m max-[359px]:w-[112px] lg:w-[188px]" />
        <span className="min-w-0 flex-1">
          <VideoTopicLabel video={video} className="mb-1" />
          <span className="line-clamp-3 break-keep text-[16px] font-bold leading-[1.45] tracking-[-0.01em] text-[#1E2621] decoration-1 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline lg:text-[18px]">
            <PhraseTitle title={video.title} />
          </span>
        </span>
      </Link>
    </li>
  );
}
