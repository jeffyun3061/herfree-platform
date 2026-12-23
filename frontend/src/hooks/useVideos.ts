'use client';

import { useState } from 'react';
import { emptyPage } from '@/domain/common/types';
import type { Video } from '@/domain/video/types';
import { useApiQuery } from '@/hooks/useApiQuery';
import * as videosApi from '@/lib/api/videos';

export function useVideos(size = 10) {
  const [page, setPage] = useState(0);
  const { data, isLoading, error, refetch } = useApiQuery(
    () => videosApi.fetchVideos({ page, size }),
    [page, size],
  );
  return { videoPage: data ?? emptyPage<Video>(), page, setPage, isLoading, error, refetch };
}

const ALL_VIDEOS_PAGE_SIZE = 50;
const ALL_VIDEOS_MAX_PAGES = 10;

export type AllVideos = { items: Video[]; complete: boolean };

/** 공개 영상을 서버 순서 그대로 끝까지 읽는다. 10쪽(500개)을 넘으면 complete=false. */
export function useAllVideos() {
  const { data, isLoading, error, refetch } = useApiQuery<AllVideos>(async () => {
    const first = await videosApi.fetchVideos({ page: 0, size: ALL_VIDEOS_PAGE_SIZE });
    const pages = Math.min(first.totalPages, ALL_VIDEOS_MAX_PAGES);
    const rest = await Promise.all(
      Array.from({ length: Math.max(0, pages - 1) }, (_, index) =>
        videosApi.fetchVideos({ page: index + 1, size: ALL_VIDEOS_PAGE_SIZE }),
      ),
    );
    const seen = new Set<number>();
    const items = [first, ...rest]
      .flatMap((page) => page.content)
      .filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)));
    return { items, complete: first.totalPages <= ALL_VIDEOS_MAX_PAGES };
  }, []);
  return { all: data, isLoading, error, refetch };
}
