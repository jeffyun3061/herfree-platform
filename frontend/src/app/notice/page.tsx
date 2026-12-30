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
        <details className="my-4 rounded-hf-m border border-[#E2DACB] p-4 text-sm leading-6">
          <summary className="cursor-pointer font-bold">[사전 안내] 비회원 홈 미리보기와 약관 변경 계획 (시행일 미정)</summary>
          <div className="mt-3 space-y-3 break-keep">
            <p>안녕하세요, 헤르프리입니다. 가입 전에 커뮤니티의 대화 주제를 살펴볼 수 있도록 미리보기를 준비하고 있습니다. 현재 비회원에게 본문과 답글은 공개되지 않습니다. 시행일과 적용 대상은 최소 30일 전에 다시 안내하겠습니다.</p>
            <p>시행 후에도 글쓴이가 글마다 직접 동의한 경우에만 비회원 홈과 공개 목록 API에서 본문 앞부분을 최대 60자까지 볼 수 있습니다. 운영자 답글도 작성 시 운영자가 공개를 선택한 첫 답글 한 건만 최대 60자까지 표시합니다. 나중에 달리는 답글에도 같은 조건을 적용합니다.</p>
            <p>대상은 자유게시판·정보공유·연애고지·검사대기의 전체 공개 글과 익명 고민 글입니다. 회원 공개 글, 비공개 게시판, 일반 회원 댓글, 첨부 이미지, 개인일지는 제외됩니다.</p>
            <p>기존 글과 답글은 자동 공개되지 않습니다. 공지에 응답하지 않아도 동의로 간주하지 않습니다. 동의하지 않아도 글을 쓸 수 있고, 시행 후에는 내가 쓴 글의 수정 화면에서 동의란을 비우고 저장하면 철회됩니다.</p>
            <p>짧은 문장에도 건강 정보가 담길 수 있으며 외부에 복사된 내용은 철회 후에도 남을 수 있습니다. 문의는 herpfree3@gmail.com으로 보내 주세요. 진료 기록은 보내지 마세요.</p>
            <p><Link className="underline" href="/terms">이용약관 제5조</Link> · <Link className="underline" href="/privacy">개인정보처리방침 3번</Link></p>
          </div>
        </details>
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
