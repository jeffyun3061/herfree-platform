'use client';

import { useMemo, useState } from 'react';
import { useAllVideos } from '@/hooks/useVideos';
import { VideoFeaturedCard, VideoPinnedCard, VideoRow } from '@/components/video/VideoListParts';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { UnderlineTabs, type UnderlineTab } from '@/components/ui/UnderlineTabs';
import { AdminPublishFab, AdminPublishLink } from '@/components/admin/AdminPublishLink';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { getErrorMessage } from '@/lib/api/client';
import { buildTopicChips, buildVideoList, VIDEO_TOPIC_LABELS, type VideoTopic } from '@/domain/video/videoList';

const ROWS_STEP = 10;

export default function VideosPage() {
  const { all, isLoading, error, refetch } = useAllVideos();
  const [topic, setTopic] = useState<VideoTopic | null>(null);
  const [visibleRows, setVisibleRows] = useState(ROWS_STEP);

  const items = useMemo(() => all?.items ?? [], [all]);
  const complete = all?.complete ?? true;
  const chips = useMemo(() => buildTopicChips(items, complete), [items, complete]);
  const view = useMemo(() => buildVideoList(items, topic), [items, topic]);
  const tabs = useMemo<UnderlineTab[]>(
    () => [
      { key: null, label: '전체', count: complete ? items.length : undefined },
      ...chips.map((chip) => ({ key: chip.topic, label: VIDEO_TOPIC_LABELS[chip.topic], count: chip.count ?? undefined })),
    ],
    [chips, complete, items.length],
  );
  const rows = view.rest.slice(0, visibleRows);
  const restTitle = topic ? `${VIDEO_TOPIC_LABELS[topic]} 영상` : '전체 영상';

  const selectTopic = (next: VideoTopic | null) => {
    setTopic(next);
    setVisibleRows(ROWS_STEP);
  };

  return (
    <>
      <div className="media-screen mx-auto max-w-app hf-scroll-pad-nav lg:max-w-[760px]">
        <ScreenHeader title="영상" titleClassName="!text-[32px] !font-bold" />

        <div className="hf-page-x">
          <div className="hidden justify-end lg:flex">
            <AdminPublishLink tab="videos" label="영상 등록" />
          </div>

          {chips.length > 0 ? (
            <div className="mt-1">
              <UnderlineTabs tabs={tabs} selectedKey={topic} onSelect={(key) => selectTopic(key as VideoTopic | null)} label="영상 주제" itemName="주제" />
            </div>
          ) : null}

          <div className="pt-5">
            {isLoading ? (
              <div role="status" aria-label="영상 불러오는 중">
                <div className="aspect-video animate-pulse rounded-hf-l bg-[#EFE8DB]" />
                <div className="mt-10 h-[108px] animate-pulse rounded-hf-m bg-[#F4EEE3]" />
              </div>
            ) : error ? (
              <div>
                <ErrorMessage message={getErrorMessage(error)} className="!rounded-hf-m" />
                <button type="button" onClick={() => void refetch()} className="hf-btn hf-btn-light mt-3 min-h-11 rounded-hf-m border border-[#CCC3B2] px-4 text-[14px] font-bold text-[#1E2621]">
                  다시 불러오기
                </button>
              </div>
            ) : items.length === 0 ? (
              <p className="border-y border-[#E2DACB] py-10 text-center text-[14px] leading-[1.7] text-[#5C645A]">아직 올라온 영상이 없어요.</p>
            ) : (
              <div className="space-y-10">
                {view.pinned ? <VideoPinnedCard video={view.pinned} /> : null}

                {view.featured ? (
                  <section aria-label="추천 영상">
                    <h2 className="hf-display mb-3 text-[20px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621]">추천 영상</h2>
                    <VideoFeaturedCard video={view.featured} />
                  </section>
                ) : null}

                {view.rest.length > 0 ? (
                  <section aria-label={restTitle}>
                    <HomeSectionHeading title={restTitle} note={complete ? `${view.rest.length}개` : undefined} />
                    <ul>
                      {rows.map((video) => (
                        <VideoRow key={video.id} video={video} />
                      ))}
                    </ul>
                    {view.rest.length > rows.length ? (
                      <button
                        type="button"
                        onClick={() => setVisibleRows((count) => count + ROWS_STEP)}
                        className="hf-btn hf-btn-light mt-4 flex h-12 w-full items-center justify-center rounded-hf-m border border-[#CCC3B2] text-[14px] font-bold text-[#1E2621] hover:bg-[#F3EDE1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        영상 더 보기
                      </button>
                    ) : null}
                  </section>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
      <AdminPublishFab tab="videos" label="영상 등록" />
    </>
  );
}
