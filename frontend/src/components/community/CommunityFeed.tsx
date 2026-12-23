'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { AdminPublishFab } from '@/components/admin/AdminPublishLink';
import { BoardTabBar } from '@/components/community/BoardTabBar';
import { CommunityPostRow, CommunityPostRowSkeleton, type CommunityAudience } from '@/components/community/CommunityPostRow';
import { CommunityPeriodToggle, CommunitySortTabs, postSortToQuery, type PostListPeriod, type PostSortOption } from '@/components/community/CommunitySortTabs';
import { SecretStoryBoardBanner } from '@/components/community/SecretStoryBoardBanner';
import { HomeNoticeStrip } from '@/components/home/HomeNoticeStrip';
import { PencilIcon } from '@/components/home/HomeIcons';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { getCommunityBoards, isAnonymousConcernBoard, isSecretStoryBoardType } from '@/domain/board/privateBoard';
import { getWritableBoards, isStaffOnlyBoardType } from '@/domain/board/types';
import { needsPostListPeriod, postListPeriodHint, postListPeriodQuery } from '@/domain/post/sort';
import { validatePostSearchKeyword } from '@/domain/post/search';
import { isStaff } from '@/domain/user/types';
import { useAuth } from '@/hooks/useAuth';
import { useBoards } from '@/hooks/useBoards';
import { useCommunityFeed } from '@/hooks/useCommunityFeed';
import { usePostList } from '@/hooks/usePosts';
import { getErrorMessage } from '@/lib/api/client';

/** 비회원 목록에서 안내 카드를 끼워 넣는 위치 */
export const GUEST_PROMPT_AFTER = 5;

type CommunityFeedProps = {
  initialBoardId?: number | null;
};

function GuestPromptCard({ loginHref }: { loginHref: string }) {
  return (
    <section aria-label="회원 안내" className="my-3 rounded-[20px] bg-[#0B3B36] px-5 pb-5 pt-6 text-white shadow-[0_18px_36px_-24px_rgba(7,37,31,.7)]">
      <h3 className="hf-display text-[20px] font-extrabold leading-[1.4] tracking-[-0.01em]">
        본문과 답변은
        <br />
        회원만 볼 수 있어요
      </h3>
      <p className="mt-2.5 text-[13px] leading-[1.7] text-white/75">
        헤르프리는 익명 기반 비공개 커뮤니티예요.
        <br />
        로그인하면 이야기를 읽고 직접 남길 수 있어요.
      </p>
      <AuthEntryLink
        href={loginHref}
        className="mt-5 flex h-[52px] items-center justify-center rounded-[14px] bg-[#FFFDF8] text-[14.5px] font-bold text-[#0B3B36] transition-opacity hover:opacity-90"
      >
        로그인하고 글 읽기
      </AuthEntryLink>
    </section>
  );
}

function PostListCard({ children }: { children: React.ReactNode }) {
  return (
    <ul className="community-feed-list hf-card overflow-hidden !px-0 [&>li+li]:border-t [&>li+li]:border-[#F2ECE1]">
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
  const isNoticeBoard = selectedBoard?.boardType === 'NOTICE';
  const isSecretStoryBoard = selectedBoard !== null && isSecretStoryBoardType(selectedBoard.boardType);
  const isPublicConcernFeed = isAnonymousConcernBoard(selectedBoard?.boardType);
  // 서버는 비회원 검색에 빈 결과를 준다. 목록 대신 로그인 안내를 보여준다.
  const isGuestSearch = isReady && !isLoggedIn && keyword !== '';

  const feed = useCommunityFeed({
    boardId: selectedBoardId,
    keyword,
    sort: postSortToQuery(sort),
    period: postListPeriodQuery(sort, period),
    viewerId: user?.userId ?? null,
    enabled: isReady && !isGuestSearch,
  });

  const noticeBoardId = useMemo(() => boards.find((board) => board.boardType === 'NOTICE')?.id ?? null, [boards]);
  const notice = usePostList(noticeBoardId, 1, '', 'createdAt,desc', undefined, {
    enabled: isReady && noticeBoardId !== null && !isNoticeBoard,
  });

  useEffect(() => {
    if (boardsLoading || communityBoards.length === 0 || selectedBoardId === null) return;
    if (communityBoards.some((board) => board.id === selectedBoardId)) return;
    setSelectedBoardId(null);
    router.replace('/community');
  }, [boardsLoading, communityBoards, selectedBoardId, router]);

  useEffect(() => {
    setSelectedBoardId(initialBoardId);
  }, [initialBoardId]);

  useEffect(() => {
    const q = searchParams.get('q')?.trim() ?? '';
    setKeyword(q && !validatePostSearchKeyword(q) ? q : '');
  }, [searchParams]);

  useEffect(() => {
    if (isNoticeBoard && sort !== 'latest') setSort('latest');
  }, [isNoticeBoard, sort]);

  const handleBoardSelect = (boardId: number | null) => {
    setSelectedBoardId(boardId);
    router.push(boardId === null ? '/community' : `/community/${boardId}`, { scroll: false });
  };

  const boardPath = selectedBoardId === null ? '/community' : `/community/${selectedBoardId}`;
  const currentPath = keyword ? `${boardPath}?q=${encodeURIComponent(keyword)}` : boardPath;
  const loginHref = `/login?from=${encodeURIComponent(currentPath)}`;

  const staffUser = isStaff(user?.role);
  const isStaffOnlyBoard = selectedBoard !== null && isStaffOnlyBoardType(selectedBoard.boardType);
  const writableBoards = getWritableBoards(boards);
  const canCommunityWrite =
    isLoggedIn &&
    !isStaffOnlyBoard &&
    !(isSecretStoryBoard && staffUser) &&
    (selectedBoardId === null ? writableBoards.length > 0 : writableBoards.some((board) => board.id === selectedBoardId));
  const writeHref = selectedBoardId !== null && canCommunityWrite ? `/community/write?boardId=${selectedBoardId}` : '/community/write';

  const { posts: feedPosts, total: feedTotal, isLoading, isLoadingMore, isLast, added, error, moreError, loadMore } = feed;
  // 전체 목록 맨 앞의 공지는 위쪽 공지 줄과 겹치므로 목록에서는 뺀다.
  // 검색 중에는 공지 수를 같은 조건으로 셀 수 없으므로 그대로 둔다.
  const hidesNotices = selectedBoardId === null && noticeBoardId !== null && keyword === '';
  const posts = hidesNotices ? feedPosts.filter((post) => post.boardType !== 'NOTICE') : feedPosts;
  const noticeTotal = notice.isLoading || notice.error ? null : notice.postPage.totalElements;
  const total = feedTotal === null ? null : hidesNotices ? (noticeTotal === null ? null : Math.max(0, feedTotal - noticeTotal)) : feedTotal;
  const listError = boardsError ?? error;
  const showList = !isGuestSearch && !listError && !isLoading && isReady;
  // 걸러낸 뒤 화면에 남은 수가 아니라 서버에서 받은 목록 기준으로 더 보기를 판단한다.
  const showMore = showList && feedPosts.length > 0 && (!isLast || added !== null || moreError !== null);
  const isGuest = audience === 'guest';
  const firstPosts = isGuest ? posts.slice(0, GUEST_PROMPT_AFTER) : posts;
  const restPosts = isGuest ? posts.slice(GUEST_PROMPT_AFTER) : [];
  const periodHint = postListPeriodHint(sort, period);

  return (
    <div className={canCommunityWrite ? 'community-screen mx-auto w-full max-w-app pb-[calc(var(--hf-scroll-pad-nav)+4rem)] lg:max-w-[760px]' : 'community-screen mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-[760px]'}>
      <ScreenHeader
        title="커뮤니티"
        subtitle={
          <>
            같은 경험을 가진 사람들의 익명 공간
            {total !== null && showList ? (
              <>
                {' · '}
                <strong className="font-bold text-primary">이야기 {total.toLocaleString('ko-KR')}개</strong>
              </>
            ) : null}
          </>
        }
      />

      {!boardsLoading && communityBoards.length > 0 && (
        <div className="hf-page-x min-w-0 pt-3">
          <BoardTabBar boards={communityBoards} selectedBoardId={selectedBoardId} onSelect={handleBoardSelect} showAllTab />
        </div>
      )}

      <div className="hf-page-x">
        {!isNoticeBoard && noticeBoardId !== null && (notice.isLoading || notice.postPage.content[0]) ? (
          <div className="mt-3">
            <HomeNoticeStrip post={notice.postPage.content[0] ?? null} isLoading={notice.isLoading} />
          </div>
        ) : null}

        {isSecretStoryBoard && <SecretStoryBoardBanner className="mt-4" />}

        {isPublicConcernFeed && (
          <div className="mt-3 rounded-[14px] bg-[#EDF4F0] p-3 text-[13px] leading-relaxed text-[#263B32]">
            <p>고민은 익명으로 올라가고 제목은 비회원에게도 보일 수 있어요. 본문과 답변은 로그인 후 볼 수 있어요.</p>
            {isReady && !isLoggedIn ? (
              <AuthEntryLink
                href={`/login?from=${encodeURIComponent(`/community/write?boardId=${selectedBoardId}`)}`}
                className="mt-2 inline-flex min-h-10 items-center rounded-xl bg-primary px-3 text-[13px] font-semibold text-white"
              >
                고민 남기기
              </AuthEntryLink>
            ) : null}
          </div>
        )}

        {keyword ? (
          <p className="mt-4 flex flex-wrap items-center gap-x-2 text-[13px] text-[#5C645A]" role="status">
            <span>
              <strong className="font-bold text-[#1E2621]">‘{keyword}’</strong> 검색 결과
            </span>
            <Link href={boardPath} className="font-semibold text-primary underline-offset-4 hover:underline" scroll={false}>
              검색 지우기
            </Link>
          </p>
        ) : null}

        {isGuestSearch ? (
          <div className="mt-3">
            <p className="hf-card px-5 py-8 text-center text-[13.5px] leading-[1.7] text-[#5C645A]">검색은 로그인 후 할 수 있어요.</p>
            <GuestPromptCard loginHref={loginHref} />
          </div>
        ) : (
          <>
            <div className="mt-4 flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              {!isNoticeBoard ? <CommunitySortTabs value={sort} onChange={setSort} /> : <span className="text-[13px] font-bold text-[#1E2621]">공지</span>}
              <span className="text-[12px] text-[#8A8F86]">
                {isGuest ? '제목은 누구나, 본문은 회원만' : total !== null && showList ? `총 ${total.toLocaleString('ko-KR')}개` : null}
              </span>
              {!isNoticeBoard && needsPostListPeriod(sort) && (
                <div className="basis-full">
                  <CommunityPeriodToggle value={period} onChange={setPeriod} />
                </div>
              )}
              {periodHint && (
                <p className="basis-full text-xs text-muted" role="status">
                  {periodHint}
                </p>
              )}
            </div>

            <div className="mt-2">
              {(isLoading || !isReady) && !listError ? (
                <div role="status" aria-label="커뮤니티 글 불러오는 중" className="hf-card overflow-hidden">
                  {[0, 1, 2, 3].map((key) => (
                    <CommunityPostRowSkeleton key={key} />
                  ))}
                </div>
              ) : null}

              {listError ? (
                <div className="py-2">
                  <ErrorMessage message={getErrorMessage(listError)} />
                  {error ? (
                    <button type="button" onClick={loadMore} className="mt-2 min-h-10 rounded-xl border border-[#E2DACB] px-4 text-[13px] font-semibold text-[#44534B]">
                      다시 불러오기
                    </button>
                  ) : null}
                </div>
              ) : null}

              {showList && posts.length === 0 && (feedPosts.length === 0 || isLast) ? (
                <div className="hf-card px-5 py-10 text-center">
                  <p className="text-[14.5px] font-bold text-[#1E2621]">
                    {keyword ? '검색 결과가 없어요' : isNoticeBoard ? '등록된 공지가 없어요' : isPublicConcernFeed ? '아직 등록된 고민이 없어요' : '아직 글이 없어요'}
                  </p>
                  <p className="mt-1.5 text-[13px] text-[#757C73]">
                    {keyword ? '다른 검색어로 찾아보세요.' : isNoticeBoard ? '새 공지가 올라오면 여기에 보여요.' : '첫 이야기를 남겨 보세요.'}
                  </p>
                </div>
              ) : null}

              {showList && feedPosts.length > 0 ? (
                <>
                  {firstPosts.length > 0 ? (
                    <PostListCard>
                      {firstPosts.map((post) => (
                        <li key={post.id}>
                          <CommunityPostRow post={post} audience={audience} />
                        </li>
                      ))}
                    </PostListCard>
                  ) : null}
                  {isGuest ? <GuestPromptCard loginHref={loginHref} /> : null}
                  {restPosts.length > 0 ? (
                    <PostListCard>
                      {restPosts.map((post) => (
                        <li key={post.id}>
                          <CommunityPostRow post={post} audience={audience} />
                        </li>
                      ))}
                    </PostListCard>
                  ) : null}
                </>
              ) : null}

              {showList && feedPosts.length === 0 && isGuest ? <GuestPromptCard loginHref={loginHref} /> : null}

              {showMore ? (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={loadMore}
                    aria-disabled={isLast || isLoadingMore}
                    className="flex h-12 w-full items-center justify-center rounded-[14px] border border-[#E2DACB] bg-hf-card text-[13.5px] font-semibold text-[#5C645A] transition-colors hover:bg-[#F7F1E6] aria-disabled:cursor-default aria-disabled:text-[#A39D8E] aria-disabled:hover:bg-hf-card"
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

      {canCommunityWrite ? (
        <Link
          href={writeHref}
          className="fixed z-30 flex h-[50px] items-center gap-1.5 rounded-full bg-[#0B3B36] px-5 text-[14.5px] font-bold text-white shadow-[0_12px_26px_-10px_rgba(11,59,54,.65)] transition-transform hover:scale-[1.03] active:scale-95"
          style={{
            bottom: 'calc(var(--hf-bottom-nav-shell-pad) + 0.75rem)',
            right: 'max(1.25rem, calc((100vw - 760px) / 2 + 1.25rem))',
          }}
        >
          <PencilIcon className="h-4 w-4 text-[#F0C778]" />
          글쓰기
        </Link>
      ) : null}

      {isNoticeBoard && <AdminPublishFab tab="notices" label="공지 올리기" />}
    </div>
  );
}
