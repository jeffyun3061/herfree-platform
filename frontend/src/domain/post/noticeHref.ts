import { isNoticeBoardType } from '@/domain/board/privateBoard';
import { APP_GUIDE_PATH, APP_GUIDE_TITLE } from '@/domain/guide/appGuide';
import type { Post } from '@/domain/post/types';

export function isAppGuideNotice(post: Pick<Post, 'title' | 'boardType'>): boolean {
  return isNoticeBoardType(post.boardType) && post.title.trim() === APP_GUIDE_TITLE;
}

/** 홈, 커뮤니티, 공지사항 목록 어디서 눌러도 같은 공지는 같은 화면을 연다. */
export function noticeHref(post: Pick<Post, 'id' | 'title' | 'boardType'>): string {
  return isAppGuideNotice(post) ? APP_GUIDE_PATH : `/community/posts/${post.id}`;
}
