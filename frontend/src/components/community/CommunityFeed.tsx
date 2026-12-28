'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { BoardTabBar } from '@/components/community/BoardTabBar';
import { CommunityNoticeLine, NoticeListLink } from '@/components/community/CommunityNoticeLine';
import { CommunityPostRow, CommunityPostRowSkeleton, type CommunityAudience } from '@/components/community/CommunityPostRow';
import { CommunityPeriodToggle, CommunitySortTabs, postSortToQuery, type PostListPeriod, type PostSortOption } from '@/components/community/CommunitySortTabs';
import { SecretStoryBoardBanner } from '@/components/community/SecretStoryBoardBanner';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { getCommunityBoards, isAnonymousConcernBoard, isNoticeBoardType, isSecretStoryBoardType, NOTICE_LIST_PATH } from '@/domain/board/privateBoard';
import { getWritableBoards, isStaffOnlyBoardType } from '@/domain/board/types';
import { needsPostListPeriod, postListPeriodHint, postListPeriodQuery } from '@/domain/post/sort';
import { validatePostSearchKeyword } from '@/domain/post/search';
import { isStaff } from '@/domain/user/types';
import { useAuth } from '@/hooks/useAuth';
import { useBoards } from '@/hooks/useBoards';
import { useCommunityFeed } from '@/hooks/useCommunityFeed';
import { usePostList } from '@/hooks/usePosts';
import { useStaffAnswers } from '@/hooks/useStaffAnswers';
import { getErrorMessage } from '@/lib/api/client';
import { cn } from '@/lib/cn';
import { redirectTo } from '@/lib/navigateBack';

type CommunityFeedProps = {
  initialBoardId?: number | null;
};

const INVITE_ACTION_CLASS =
  'hf-btn flex h-11 shrink-0 items-center justify-center rounded-hf-m bg-[#FFFDF8] px-4 text-[14px] font-bold text-[#0B3B36] hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFDF8]';

/** 회원에게는 글쓰기, 비회원에게는 로그인을 권하는 안내. 폰에서는 제목 아래 한 줄, PC에서는 옆 칸(stacked)에 한 번만 보인다. */
function InviteBar({ label, title, note, stacked = false, children }: { label: string; title: string; note: string; stacked?: boolean; children: React.ReactNode }) {
  return (
    <section aria-label={label} className={cn('rounded-hf-l bg-[#0B3B36] text-white', stacked ? 'flex flex-col gap-4 p-5' : 'mt-3 flex min-h-[68px] items-center justify-between gap-3 py-3 pl-5 pr-3 lg:hidden')}>
      <p className="min-w-0 break-keep">
        <strong className="block text-[16px] font-bold leading-[1.4]">{title}</strong>
        <span className="block text-[12px] leading-[1.5] text-white/80">{note}</span>
      </p>
      {children}
    </section>
  );
}

function PostList({ children }: { children: React.ReactNode }) {
  return (
    <ul className="community-feed-list !px-0 [&>li]:border-b [&>li]:border-[#E2DACB]">
      {children}
    </ul>
  );
}

export function CommunityFeed({ initialBoardId = null }: CommunityFeedProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoggedIn, isReady, user } = useAuth();
  const { boards, isLoading: boardsLoading, error: boardsError } = useBoards();
  const [selectedBoardId, setSelectedBoardId] = useState<number | null>(initialBoardId);
  const [keyword, setKeyword] = useState('');
  const [sort, setSort] = useState<PostSortOption>('latest');
  const [period, setPeriod] = useState<PostListPeriod>('week');
  const communityBoards = useMemo(() => getCommunityBoards(boards), [boards]);
  const audience: CommunityAudience = isLoggedIn ? 'member' : 'guest';

  const selectedBoard = selectedBoardId !== null ? boards.find((board) => board.id === selectedBoardId) ?? null : null;
  // 예전 공지 탭 주소(/community/1)로 들어오면 공지사항 화면으로 보낸다.
  const isNoticeBoard = isNoticeBoardType(selectedBoard?.boardType);
  const isSecretStoryBoard = selectedBoard !== null && isSecretStoryBoardType(selectedBoard.boardType);
  const isPublicConcernFeed = isAnonymousConcernBoard(selectedBoard?.boardType);
  // 공지 게시판 주소인지 알기 전에 공지 글이 잠깐 보이지 않게 게시판 정보를 기다린다.
  const isBoardPending = selectedBoardId !== null && boardsLoading;
  // 서버는 비회원 검색에 빈 결과를 준다. 목록 대신 로그인 안내를 보여준다.
  const isGuestSearch = isReady && !isLoggedIn && keyword !== '';

  const feed = useCommunityFeed({
    boardId: selectedBoardId,
    keyword,
    sort: postSortToQuery(sort),
    period: postListPeriodQuery(sort, period),
    viewerId: user?.userId ?? null,
    enabled: isReady && !isGuestSearch && !isBoardPending && !isNoticeBoard,
  });

  const noticeBoardId = useMemo(() => boards.find((board) => isNoticeBoardType(board.boardType))?.id ?? null, [boards]);
  // 서버는 상단 고정한 공지를 맨 앞에 준다. 커뮤니티에는 그 한 건만 보여준다.
  const notice = usePostList(noticeBoardId, 1, '', 'createdAt,desc', undefined, {
    enabled: isReady && noticeBoardId !== null && !isNoticeBoard,
  });

  useEffect(() => {
    if (isNoticeBoard) {
      redirectTo(router, NOTICE_LIST_PATH);
      return;
    }
    if (boardsLoading || communityBoards.length === 0 || selectedBoardId === null) return;
    if (communityBoards.some((board) => board.id === selectedBoardId)) return;
    setSelectedBoardId(null);
    router.replace('/community');
  }, [boardsLoading, communityBoards, isNoticeBoard, selectedBoardId, router]);

  useEffect(() => {
    setSelectedBoardId(initialBoardId);
  }, [initialBoardId]);

  useEffect(() => {
    const q = searchParams.get('q')?.trim() ?? '';
    setKeyword(q && !validatePostSearchKeyword(q) ? q : '');
  }, [searchParams]);

  const handleBoardSelect = (boardId: number | null) => {
    setSelectedBoardId(boardId);
    router.push(boardId === null ? '/community' : `/community/${boardId}`, { scroll: false });
  };

  const boardPath = selectedBoardId === null ? '/community' : `/community/${selectedBoardId}`;
  const currentPath = keyword ? `${boardPath}?q=${encodeURIComponent(keyword)}` : boardPath;
  const loginHref = `/login?from=${encodeURIComponent(currentPath)}`;

  const staffUser = isStaff(user?.role);
  const isStaffOnlyBoard = selectedBoard !== null && isStaffOnlyBoardType(selectedBoard.boardType);
  const writableBoards = getWritableBoards(boards).filter((board) => !(staffUser && isSecretStoryBoardType(board.boardType)));
  const canCommunityWrite =
    isLoggedIn &&
    !isStaffOnlyBoard &&
    (selectedBoardId === null ? writableBoards.length > 0 : writableBoards.some((board) => board.id === selectedBoardId));
  const writeHref = selectedBoardId !== null && canCommunityWrite ? `/community/write?boardId=${selectedBoardId}` : '/community/write';

  const { posts: feedPosts, total: feedTotal, isLoading, isLoadingMore, isLast, added, error, moreError, loadMore } = feed;
  // 전체 목록 맨 앞의 공지는 위쪽 공지 줄과 겹치므로 목록에서는 뺀다.
  // 검색 중에는 공지 수를 같은 조건으로 셀 수 없으므로 그대로 둔다.
  const hidesNotices = selectedBoardId === null && noticeBoardId !== null && keyword === '';
  const posts = hidesNotices ? feedPosts.filter((post) => post.boardType !== 'NOTICE') : feedPosts;
  const answers = useStaffAnswers(posts, isReady && isLoggedIn);
  const noticeTotal = notice.isLoading || notice.error ? null : notice.postPage.totalElements;
  const total = feedTotal === null ? null : hidesNotices ? (noticeTotal === null ? null : Math.max(0, feedTotal - noticeTotal)) : feedTotal;
  const listError = boardsError ?? error;
  const showList = !isGuestSearch && !listError && !isLoading && isReady && !isBoardPending && !isNoticeBoard;
  // 걸러낸 뒤 화면에 남은 수가 아니라 서버에서 받은 목록 기준으로 더 보기를 판단한다.
  const showMore = showList && feedPosts.length > 0 && (!isLast || added !== null || moreError !== null);
  const isGuest = isReady && !isLoggedIn;
  // 글을 쓸 수 있는지는 게시판을 받은 뒤에 알 수 있다. 그동안은 누를 수 없는 빈 자리만 잡아 화면이 밀리지 않게 한다.
  const isInvitePending = !isReady || (isLoggedIn && boardsLoading);
  const periodHint = postListPeriodHint(sort, period);

  const renderInvite = (stacked: boolean) => {
    if (canCommunityWrite) {
      return (
        <InviteBar label="글쓰기 안내" title="하고 싶은 말이 있나요?" note="익명으로 쓸 수 있어요" stacked={stacked}>
          <Link href={writeHref} className={INVITE_ACTION_CLASS}>
            글쓰기
          </Link>
        </InviteBar>
      );
    }
    if (!isGuest) return null;
    return (
      <InviteBar label="회원 안내" title="글은 로그인하면 보여요" note="익명으로 쓸 수도 있어요" stacked={stacked}>
        <AuthEntryLink href={loginHref} className={INVITE_ACTION_CLASS}>
          로그인
        </AuthEntryLink>
      </InviteBar>
    );
  };
  const mainNotice = notice.postPage.content[0] ?? null;

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start lg:gap-6">
      <div className="community-screen pc-panel mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-none">
        <ScreenHeader title="커뮤니티" titleClassName="!text-[32px] !font-bold" />

        <div className="hf-page-x">
          {isInvitePending ? <div className="mt-3 h-[68px] animate-pulse rounded-hf-l bg-[#EFE8DB] lg:hidden" aria-hidden /> : renderInvite(false)}

          {!boardsLoading && communityBoards.length > 0 ? (
            <div className="mt-1 min-w-0">
              <BoardTabBar boards={communityBoards} selectedBoardId={selectedBoardId} onSelect={handleBoardSelect} showAllTab variant="underline" />
            </div>
          ) : null}

          {noticeBoardId !== null ? (
            <div className="lg:hidden">
              <CommunityNoticeLine post={mainNotice} isLoading={notice.isLoading} />
            </div>
          ) : null}

          {isSecretStoryBoard && <SecretStoryBoardBanner className="mt-4" />}

          {isPublicConcernFeed && (
            <div className="flex min-h-11 items-center justify-between gap-3 border-b border-[#E8E0D2] text-[14px] text-[#44534B]">
              <p className="min-w-0 break-keep py-2 leading-[1.5]">제목은 비회원에게도 보일 수 있어요</p>
              {isGuest ? (
                <AuthEntryLink
                  href={`/login?from=${encodeURIComponent(`/community/write?boardId=${selectedBoardId}`)}`}
                  className="inline-flex min-h-11 shrink-0 items-center font-bold text-primary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  고민 남기기
                </AuthEntryLink>
              ) : null}
            </div>
          )}

          {keyword ? (
            <p className="mt-3 flex flex-wrap items-center gap-x-2 text-[14px] text-[#5C645A]" role="status">
              <span>
                <strong className="font-bold text-[#1E2621]">‘{keyword}’</strong> 검색 결과
              </span>
              <Link href={boardPath} className="font-semibold text-primary underline-offset-4 hover:underline" scroll={false}>
                검색 지우기
              </Link>
            </p>
          ) : null}

          {isGuestSearch ? (
            <p className="mt-3 border-t border-[#CCC3B2] px-5 py-8 text-center text-[14px] leading-[1.6] text-[#5C645A]">검색은 로그인 후 할 수 있어요.</p>
          ) : (
            <>
              <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
                <span className="text-[12px] text-[#666D64]">
                  {total !== null && showList ? `이야기 ${total.toLocaleString('ko-KR')}개` : null}
                </span>
                <CommunitySortTabs value={sort} onChange={setSort} />
                {needsPostListPeriod(sort) && (
                  <div className="basis-full pb-3">
                    <CommunityPeriodToggle value={period} onChange={setPeriod} />
                  </div>
                )}
                {periodHint && (
                  <p className="basis-full pb-3 text-[12px] text-[#666D64]" role="status">
                    {periodHint}
                  </p>
                )}
              </div>

              {/* 굵은 윗선은 목록이 시작되는 곳에 한 번만 쓴다. */}
              <div className="border-t border-[#CCC3B2]">
                {(isLoading || !isReady || isBoardPending || isNoticeBoard) && !listError ? (
                  <div role="status" aria-label="커뮤니티 글 불러오는 중">
                    {[0, 1, 2, 3].map((key) => (
                      <CommunityPostRowSkeleton key={key} />
                    ))}
                  </div>
                ) : null}

                {listError ? (
                  <div className="py-2">
                    <ErrorMessage message={getErrorMessage(listError)} />
                    {error ? (
                      <button type="button" onClick={loadMore} className="hf-btn hf-btn-light mt-2 min-h-11 rounded-hf-m border border-[#CCC3B2] px-4 text-[14px] font-semibold text-[#44534B]">
                        다시 불러오기
                      </button>
                    ) : null}
                  </div>
                ) : null}

                {showList && posts.length === 0 && (feedPosts.length === 0 || isLast) ? (
                  <div className="border-b border-[#E2DACB] px-5 py-10 text-center">
                    <p className="text-[16px] font-bold text-[#1E2621]">
                      {keyword ? '검색 결과가 없어요' : isPublicConcernFeed ? '아직 등록된 고민이 없어요' : '아직 글이 없어요'}
                    </p>
                    <p className="mt-1 text-[14px] text-[#5C645A]">
                      {keyword ? '다른 검색어로 찾아보세요.' : '첫 이야기를 남겨 보세요.'}
                    </p>
                  </div>
                ) : null}

                {showList && posts.length > 0 ? (
                  <PostList>
                    {posts.map((post) => (
                      <li key={post.id}>
                        <CommunityPostRow post={post} audience={audience} showBoard={selectedBoardId === null} answer={answers[post.id]} />
                      </li>
                    ))}
                  </PostList>
                ) : null}

                {showMore ? (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={loadMore}
                      aria-disabled={isLast || isLoadingMore}
                      className="hf-btn hf-btn-light flex h-12 w-full items-center justify-center rounded-hf-m border border-[#CCC3B2] text-[14px] font-bold text-[#1E2621] hover:bg-[#F3EDE1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-disabled:cursor-default aria-disabled:border-[#E2DACB] aria-disabled:font-medium aria-disabled:text-[#6B7269] aria-disabled:hover:bg-transparent"
                    >
                      {moreError ? '불러오지 못했어요 · 다시 시도' : isLoadingMore ? '불러오는 중…' : isLast ? '마지막 이야기예요' : '이야기 더 보기'}
                    </button>
                  </div>
                ) : null}
                <p role="status" className="sr-only">
                  {moreError
                    ? '이야기를 더 불러오지 못했어요.'
                    : added !== null
                      ? added > 0
                        ? `이야기 ${added}개를 더 불러왔어요.`
                        : '더 불러올 이야기가 없어요.'
                      : ''}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      <aside aria-label="커뮤니티 안내" className="sticky top-[88px] hidden space-y-4 lg:block">
        {isInvitePending ? <div className="h-[146px] animate-pulse rounded-hf-l bg-[#E0D6C5]" aria-hidden /> : renderInvite(true)}
        {mainNotice ? (
          <section aria-labelledby="community-side-notice" className="pc-panel px-5 pb-2 pt-3">
            <div className="flex items-center justify-between gap-3">
              <h2 id="community-side-notice" className="text-[16px] font-bold text-[#1E2621]">공지</h2>
              <NoticeListLink />
            </div>
            <Link href={`/community/posts/${mainNotice.id}`} className="flex min-h-11 items-center border-t border-[#E2DACB] py-2.5 text-[14px] leading-[1.5] text-[#1E2621] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              <span className="line-clamp-2 break-keep">{mainNotice.title}</span>
            </Link>
          </section>
        ) : null}
      </aside>
    </div>
  );
}
