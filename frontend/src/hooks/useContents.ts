'use client';

import { useState } from 'react';
import { emptyPage } from '@/domain/common/types';
import type { Content } from '@/domain/content/types';
import { useApiQuery } from '@/hooks/useApiQuery';
import * as contentsApi from '@/lib/api/contents';

export function useContentList(category?: string, size = 10) {
  const [page, setPage] = useState(0);
  const { data, isLoading, error, refetch } = useApiQuery(
    () => contentsApi.fetchContents({ category, page, size }),
    [category, page, size],
  );
  return { contentPage: data ?? emptyPage<Content>(), page, setPage, isLoading, error, refetch };
}

export function useContentDetail(contentId: number, initialContent: Content | null = null) {
  const { data, isLoading, error } = useApiQuery(
    () => contentsApi.fetchContent(contentId),
    [contentId],
    { initialData: initialContent },
  );
  return { content: data, isLoading, error };
}

/** 공개 칼럼을 서버가 주는 최대 크기(50)로 끝까지 읽는다. 10쪽(500개)을 넘으면 complete=false. */
const ALL_CONTENTS_PAGE_SIZE = 50;
const ALL_CONTENTS_MAX_PAGES = 10;

export type AllContents = { items: Content[]; complete: boolean };

export function useAllContents(initialAll: AllContents | null = null) {
  const { data, isLoading, error, refetch } = useApiQuery<AllContents>(async () => {
    const first = await contentsApi.fetchContents({ page: 0, size: ALL_CONTENTS_PAGE_SIZE });
    const pages = Math.min(first.totalPages, ALL_CONTENTS_MAX_PAGES);
    const rest = await Promise.all(
      Array.from({ length: Math.max(0, pages - 1) }, (_, index) =>
        contentsApi.fetchContents({ page: index + 1, size: ALL_CONTENTS_PAGE_SIZE }),
      ),
    );
    const seen = new Set<number>();
    const items = [first, ...rest]
      .flatMap((page) => page.content)
      .filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)));
    return { items, complete: first.totalPages <= ALL_CONTENTS_MAX_PAGES };
  }, [], { initialData: initialAll });
  return { all: data, isLoading, error, refetch };
}
