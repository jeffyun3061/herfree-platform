'use client';

import { useMemo, useState } from 'react';
import { useAllVideos } from '@/hooks/useVideos';
import { VideoFeaturedCard, VideoPinnedCard, VideoRow } from '@/components/video/VideoListParts';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { AdminPublishFab, AdminPublishLink } from '@/components/admin/AdminPublishLink';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { getErrorMessage } from '@/lib/api/client';
import { buildTopicChips, buildVideoList, VIDEO_TOPIC_LABELS, type VideoTopic } from '@/domain/video/videoList';
import { cn } from '@/lib/cn';

const ROWS_STEP = 10;

export default function VideosPage() {
  const { all, isLoading, error, refetch } = useAllVideos();
  const [topic, setTopic] = useState<VideoTopic | null>(null);
  const [visibleRows, setVisibleRows] = useState(ROWS_STEP);

  const items = useMemo(() => all?.items ?? [], [all]);
  const complete = all?.complete ?? true;
  const chips = useMemo(() => buildTopicChips(items, complete), [items, complete]);
  const view = useMemo(() => buildVideoList(items, topic), [items, topic]);
  const rows = view.rest.slice(0, visibleRows);

  const selectTopic = (next: VideoTopic | null) => {
    setTopic(next);
    setVisibleRows(ROWS_STEP);
  };

  return (
    <>
      <div className="media-screen mx-auto max-w-app hf-scroll-pad-nav lg:max-w-[760px]">
        <ScreenHeader
          eyebrow="헤르프리 미디어"
          title="영상"
          subtitle="회복과 건강에 관한 이야기를 영상으로 만나보세요"
          tone="media"
          titleClassName="font-semibold text-[#15201D]"
        />

        <div className="mx-5 mt-4 hidden items-start justify-end gap-3 lg:flex">
          <AdminPublishLink tab="videos" label="영상 등록" />
        </div>

        {chips.length > 0 ? (
          <div className="mt-[18px] flex gap-2 overflow-x-auto px-5 pb-1 pr-10 scrollbar-hide" role="group" aria-label="영상 주제">
            {[{ topic: null as VideoTopic | null, count: complete ? items.length : null }, ...chips].map((chip) => (
              <button
                key={chip.topic ?? 'all'}
                type="button"
                aria-pressed={topic === chip.topic}
                onClick={() => selectTopic(chip.topic)}
                className={cn('community-chip', topic === chip.topic ? 'community-chip-active' : 'community-chip-inactive')}
              >
                {chip.topic ? VIDEO_TOPIC_LABELS[chip.topic] : '전체'}
                {chip.count != null ? <span className="opacity-70">{` ${chip.count}`}</span> : null}
              </button>
            ))}
          </div>
        ) : null}

        <div className="mt-[14px] space-y-3 px-5">
          {isLoading ? (
            <div className="space-y-3" role="status" aria-label="영상 불러오는 중">
              <div className="hf-card aspect-video animate-pulse" />
              <div className="hf-card h-[180px] animate-pulse" />
            </div>
          ) : error ? (
            <div className="space-y-3">
              <ErrorMessage message={getErrorMessage(error)} />
              <button
                type="button"
                onClick={() => void refetch()}
                className="min-h-10 rounded-xl border border-[#E2DACB] px-4 text-[13px] font-semibold text-[#44534B]"
              >
                다시 불러오기
              </button>
            </div>
          ) : items.length === 0 ? (
            <EmptyState title="등록된 영상이 없습니다" description="곧 마음을 덜어주는 영상이 준비될 예정입니다." />
          ) : (
            <>
              {view.pinned ? <VideoPinnedCard video={view.pinned} /> : null}

              {view.featured ? (
                <section aria-labelledby="video-featured-heading">
                  <h2 id="video-featured-heading" className="mb-2 mt-4 px-1 text-[15px] font-bold text-[#1E2621]">
                    추천 영상
                  </h2>
                  <VideoFeaturedCard video={view.featured} />
                </section>
              ) : null}

              {view.rest.length > 0 ? (
                <section aria-labelledby="video-rest-heading">
                  <h2 id="video-rest-heading" className="mb-2 mt-4 flex items-baseline justify-between px-1">
                    <span className="text-[15px] font-bold text-[#1E2621]">
                      {topic ? `${VIDEO_TOPIC_LABELS[topic]} 영상` : '전체 영상'}
                    </span>
                    {complete ? <span className="text-[12px] font-normal text-[#6B7268]">{view.rest.length}개</span> : null}
                  </h2>
                  <ul className="hf-card overflow-hidden">
                    {rows.map((video) => (
                      <VideoRow key={video.id} video={video} />
                    ))}
                  </ul>
                  {view.rest.length > rows.length ? (
                    <button
                      type="button"
                      onClick={() => setVisibleRows((count) => count + ROWS_STEP)}
                      className="mt-3 flex min-h-11 w-full items-center justify-center rounded-[14px] border border-[#E2DACB] bg-hf-card text-[13.5px] font-semibold text-[#44534B]"
                    >
                      영상 더 보기
                    </button>
                  ) : null}
                </section>
              ) : null}
            </>
          )}
        </div>
      </div>
      <AdminPublishFab tab="videos" label="영상 등록" />
    </>
  );
}
