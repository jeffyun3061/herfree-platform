'use client';

import { getCommunityBoardTabLabel } from '@/domain/board/privateBoard';
import type { Post } from '@/domain/post/types';
import * as postsApi from '@/features/community/api';
import { useApiQuery } from '@/hooks/useApiQuery';

const PAGE_SIZE = 30;
const MAX_PAGES = 3;

function isHomePost(post: Post): boolean {
  return post.boardType !== 'NOTICE' && getCommunityBoardTabLabel(post.boardType) !== undefined;
}

/** 홈에 보여줄 최신 글. 서버가 공지를 맨 앞에 주므로 공지를 빼고 모자라면 다음 쪽까지 읽는다. */
export function useHomeCommunityPosts(count = 6, boardId?: number, isGuest = false) {
  return useApiQuery<Post[]>(async () => {
    const posts: Post[] = [];
    for (let page = 0; page < MAX_PAGES && posts.length < count; page += 1) {
      const pageData = isGuest
        ? await postsApi.fetchGuestHomePosts(boardId, page, PAGE_SIZE)
        : await postsApi.fetchPosts(boardId, page, PAGE_SIZE);
      posts.push(...pageData.content.filter(isHomePost));
      if (page + 1 >= pageData.totalPages) break;
    }
    return posts.slice(0, count);
  }, [count, boardId, isGuest]);
}
