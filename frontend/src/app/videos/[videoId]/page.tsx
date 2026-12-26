'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useAllVideos } from '@/hooks/useVideos';
import { useAskAnonymouslyLink } from '@/hooks/useAskAnonymouslyLink';
import { fetchVideo } from '@/lib/api/videos';
import { VideoPlayerSection } from '@/components/video/VideoPlayerSection';
import { VideoRow, VideoTopicLabel } from '@/components/video/VideoListParts';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { PhraseTitle } from '@/components/ui/PhraseTitle';
import { Button } from '@/components/ui/Button';
import { ShareIcon } from '@/components/ui/ShareIcon';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import { ReadableContent } from '@/components/content/ReadableContent';
import { shareContent } from '@/domain/content/share';
import { getFaqsByCategory } from '@/domain/faq/explore';
import {
  findRelatedVideos,
  normalizeVideoTopic,
  shouldShowDescription,
  VIDEO_TOPIC_FAQ_CATEGORY,
  VIDEO_TOPIC_LABELS,
} from '@/domain/video/videoList';
import { getErrorMessage } from '@/lib/api/client';
import { navigateBack } from '@/lib/navigateBack';

const SHARE_MESSAGES = {
  copied: '링크를 복사했어요',
  failed: '링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요',
} as const;

function YoutubeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" className="h-[17px] w-[17px]" aria-hidden>
      <rect x="3" y="5.5" width="18" height="13" rx="3.5" />
      <path d="M10.5 9.5v5l4-2.5z" fill="currentColor" />
    </svg>
  );
}

function QuestionIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="h-[17px] w-[17px]" aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.8 9.6a2.3 2.3 0 0 1 4.4.9c0 1.6-2.2 1.9-2.2 3.3" />
      <circle cx="12" cy="16.6" r=".6" fill="currentColor" />
    </svg>
  );
}

const ACTION_BUTTON =
  'flex flex-1 items-center justify-center gap-1.5 min-h-12 rounded-hf-m border border-[#CCC3B2] px-2 text-[14px] font-bold text-[#1E2621] transition-colors hover:bg-[#F3EDE1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export default function VideoDetailPage() {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const videoId = Number(params.videoId);

  const { data: video, isLoading, error } = useApiQuery(() => fetchVideo(videoId), [videoId]);
  const { all } = useAllVideos();
  const { askHref, hasAskBoard } = useAskAnonymouslyLink();
  const [shareMessage, setShareMessage] = useState<string | null>(null);

  const related = useMemo(() => (video && all ? findRelatedVideos(all.items, video) : null), [video, all]);

  if (isLoading) return <LoadingSpinner label="영상 불러오는 중…" />;

  if (error || !video) {
    return (
      <div className="px-4 py-6">
        <ErrorMessage message={error ? getErrorMessage(error) : '영상을 찾을 수 없습니다.'} />
        <Link href="/videos" className="mt-4 inline-block">
          <Button size="sm" variant="secondary">
            영상 목록으로
          </Button>
        </Link>
      </div>
    );
  }

  const topic = normalizeVideoTopic(video.topic);
  const faqCategory = topic ? VIDEO_TOPIC_FAQ_CATEGORY[topic] : null;
  const faqCount = faqCategory ? getFaqsByCategory(faqCategory).length : 0;

  const relatedTitle = related?.sameTopic && topic ? `${VIDEO_TOPIC_LABELS[topic]} 영상 더 보기` : '다른 영상 더 보기';

  const handleShare = async () => {
    const result = await shareContent({ title: video.title, url: new URL(`/videos/${video.id}`, window.location.origin).toString() });
    setShareMessage(result === 'copied' || result === 'failed' ? SHARE_MESSAGES[result] : null);
    if (result === 'copied') setTimeout(() => setShareMessage(null), 2500);
  };

  return (
    <article className="mx-auto max-w-app pb-[60px] lg:max-w-[760px] lg:pb-10">
      <div className="flex items-center justify-between px-3 pb-2.5" style={{ paddingTop: 'var(--hf-page-pt)' }}>
        <button
          type="button"
          onClick={() => navigateBack(router, { pathname, fallbackHref: '/videos' })}
          className="flex min-h-11 items-center gap-1 rounded-full pl-1.5 pr-3 text-[16px] font-bold text-[#1E2621]"
          aria-label="영상 목록으로 돌아가기"
        >
          <ChevronRightIcon className="h-5 w-5 rotate-180" />
          <span aria-hidden>영상</span>
        </button>
        <button
          type="button"
          aria-label="영상 공유하기"
          onClick={() => void handleShare()}
          className="flex h-11 w-11 items-center justify-center rounded-full text-[#1E2621] hover:bg-black/[0.04]"
        >
          <ShareIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="hf-page-x">
        <VideoPlayerSection youtubeVideoId={video.youtubeVideoId} title={video.title} />
      </div>

      <p
        role="status"
        className={shareMessage ? 'mx-[var(--hf-page-px)] mt-3 break-keep rounded-hf-m bg-[#E6F1EC] px-4 py-3 text-center text-[14px] font-medium text-[#0B3B36]' : 'sr-only'}
      >
        {shareMessage}
      </p>

      <div className="hf-page-x pt-5">
        <header>
          <VideoTopicLabel video={video} className="mb-1.5" />
          <h1 className="break-keep text-[22px] font-bold leading-[1.45] tracking-[-0.01em] text-[#1E2621] [overflow-wrap:anywhere]"><PhraseTitle title={video.title} /></h1>
        </header>

        {shouldShowDescription(video) ? (
          <div className="mt-3">
            <ReadableContent text={video.description ?? ''} variant="video" />
          </div>
        ) : null}

        <div className="mt-5 flex gap-2.5">
          <a href={video.youtubeUrl} target="_blank" rel="noopener noreferrer" className={ACTION_BUTTON}>
            <YoutubeIcon />
            유튜브에서 보기
          </a>
          {faqCategory && faqCount > 0 ? (
            <Link href={`/qna?category=${encodeURIComponent(faqCategory)}`} className={ACTION_BUTTON}>
              <QuestionIcon />
              관련 FAQ {faqCount}개
            </Link>
          ) : null}
        </div>

        <section className="mt-8 flex items-center gap-3 rounded-hf-l bg-[#0B3B36] py-4 pl-5 pr-3 text-white" aria-label="커뮤니티에 물어보기">
          <p className="min-w-0 flex-1">
            <span className="block break-keep text-[16px] font-bold leading-[1.45]"><PhraseTitle title="영상 보고 궁금한 점, 익명으로 물어보기" /></span>
            <span className="mt-0.5 block break-keep text-[12px] leading-[1.5] text-white/80">같은 경험을 한 사람들이 답해줘요</span>
          </p>
          <AuthEntryLink href={askHref} className="flex h-11 shrink-0 items-center rounded-hf-m bg-[#FFFDF8] px-4 text-[14px] font-bold text-[#0B3B36] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFDF8]">
            {hasAskBoard ? '글쓰기' : '둘러보기'}
          </AuthEntryLink>
        </section>

        {related && related.items.length > 0 ? (
          <section aria-label={relatedTitle} className="mt-10">
            <HomeSectionHeading title={relatedTitle} href="/videos" linkLabel="전체 영상 보기" />
            <ul>
              {related.items.map((item) => (
                <VideoRow key={item.id} video={item} />
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
}
