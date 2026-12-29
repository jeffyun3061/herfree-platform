'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useBoards } from '@/hooks/useBoards';
import { usePostList } from '@/hooks/usePosts';
import { formatRelativeTime } from '@/domain/common/format';
import { noticeHref } from '@/domain/post/noticeHref';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { AdminPublishFab, AdminPublishLink } from '@/components/admin/AdminPublishLink';
import { SubpageTitleRow } from '@/components/mypage/MyPageSubpage';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { Pagination, PLAIN_PAGINATION_CLASS } from '@/components/common/Pagination';
import { getErrorMessage } from '@/lib/api/client';

export default function NoticePage() {
  const { boards, isLoading: boardsLoading, error: boardsError } = useBoards();
  const noticeBoardId = useMemo(
    () => boards.find((board) => board.boardType === 'NOTICE')?.id ?? null,
    [boards],
  );
  const { postPage, page, setPage, isLoading, error } = usePostList(
    noticeBoardId,
    20,
    '',
    'createdAt,desc',
    undefined,
    { enabled: noticeBoardId !== null },
  );

  return (
    <div className="mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-[760px]">
      <div className="hf-page-top hf-page-x">
        <SubpageTitleRow title="공지사항" />
        <div className="hidden justify-end pt-3 empty:hidden lg:flex">
          <AdminPublishLink tab="notices" label="공지 올리기" />
        </div>

        {isLoading || boardsLoading ? (
          <div className="py-10">
            <LoadingSpinner label="공지사항을 불러오는 중..." />
          </div>
        ) : error || boardsError ? (
          <ErrorMessage message={error ? getErrorMessage(error) : boardsError ?? ''} className="mt-4 !rounded-hf-m" />
        ) : postPage.content.length > 0 ? (
          <ul>
            {postPage.content.map((post) => (
              <li key={post.id} className="border-b border-[#E2DACB]">
                <Link href={noticeHref(post)} className="group flex items-center gap-3 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 break-keep text-[16px] font-bold leading-[1.45] text-[#1E2621] decoration-1 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">
                      {post.title}
                    </span>
                    {post.contentPreview ? (
                      <span className="mt-1 line-clamp-2 break-keep text-[14px] leading-[1.6] text-[#5C645A] [overflow-wrap:anywhere]">{post.contentPreview}</span>
                    ) : null}
                    <span className="mt-1.5 block text-[12px] text-[#666D64]">{formatRelativeTime(post.createdAt)}</span>
                  </span>
                  <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#8D8877]" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-b border-[#E2DACB] py-10 text-center text-[14px] leading-[1.7] text-[#5C645A]">아직 등록된 공지가 없어요.</p>
        )}
        <div className={PLAIN_PAGINATION_CLASS}>
          <Pagination page={page} totalPages={postPage.totalPages} onPageChange={setPage} />
        </div>
      </div>
      <AdminPublishFab tab="notices" label="공지 올리기" />
    </div>
  );
}
