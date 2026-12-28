'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { UnderlineTabs, type UnderlineTab } from '@/components/ui/UnderlineTabs';
import {
  ConsultHeader,
  ConsultIcon,
  InquiryRow,
  useConsultBack,
} from '@/components/consult/ConsultParts';
import { useAuth } from '@/hooks/useAuth';
import { useBoards } from '@/hooks/useBoards';
import { useAskAnonymouslyLink } from '@/hooks/useAskAnonymouslyLink';
import { useInquiryFeed } from '@/hooks/useInquiryFeed';
import { INQUIRY_BOARD_TYPES, filterInquiries, type InquiryStatusFilter } from '@/domain/consult/inquiry';
import { FAQ_ENTRIES } from '@/domain/faq/explore';
import { isStaff } from '@/domain/user/types';

const WRITE_PATH = '/consult/write';

const PROMISES = [
  { icon: 'lock', label: '비공개', sub: '나와 운영자만' },
  { icon: 'reply', label: '운영자 답변', sub: '순서대로 확인' },
  { icon: 'free', label: '무료', sub: '비용 없음' },
] as const;

export function ConsultHome() {
  const back = useConsultBack('/mypage');
  const { isReady, isLoggedIn, user } = useAuth();
  const staffUser = isStaff(user?.role);
  const { askHref } = useAskAnonymouslyLink();

  return (
    <main className="mx-auto max-w-app hf-scroll-pad-nav lg:max-w-[760px] lg:pb-12">
      <ConsultHeader title="상담문의" onBack={back} backLabel="이전 화면으로" />

      <div className="hf-page-x space-y-10 pt-6">
        <section>
          <h2 className="hf-display break-keep text-[26px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621]">
            무엇이든
            <br />
            편하게 물어보세요
          </h2>
          <ul className="mt-6 grid grid-cols-3 divide-x divide-[#E2DACB] border-y border-[#E2DACB] py-4">
            {PROMISES.map((item) => (
              <li key={item.label} className="flex flex-col items-center px-1 text-center">
                <ConsultIcon name={item.icon} className="h-5 w-5 text-[#15695E]" />
                <span className="mt-1.5 text-[14px] font-bold text-[#1E2621]">{item.label}</span>
                <span className="mt-0.5 break-keep text-[12px] text-[#666D64]">{item.sub}</span>
              </li>
            ))}
          </ul>
          {!staffUser && (
            <AuthEntryLink
              href={isLoggedIn ? WRITE_PATH : `/login?from=${encodeURIComponent(WRITE_PATH)}`}
              className="hf-btn hf-btn-dark mt-5 flex min-h-[52px] items-center justify-center gap-2 rounded-hf-m bg-[#0B3B36] text-[16px] font-bold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ConsultIcon name="pencil" className="h-[18px] w-[18px]" />
              문의 남기기
            </AuthEntryLink>
          )}
        </section>

        {isReady && isLoggedIn && user ? <InquiryListSection key={user.userId} staffUser={staffUser} /> : null}

        <section aria-label="먼저 찾아보면 더 빨라요">
          <HomeSectionHeading title="먼저 찾아보면 더 빨라요" />
          <ul>
            <HelpRow
              href="/qna"
              icon="question"
              title="FAQ에서 찾기"
              sub={`확진·재발·연애 질문 ${FAQ_ENTRIES.length}개`}
            />
            <HelpRow
              href={askHref}
              icon="talk"
              title="커뮤니티에 익명으로 묻기"
              sub="같은 경험을 한 사람들이 답해줘요"
              auth
            />
          </ul>
          <p className="mt-5 flex items-start gap-1.5 break-keep text-[12px] leading-[1.6] text-[#666D64]">
            <ConsultIcon name="shield" className="mt-[2px] h-3.5 w-3.5 shrink-0" />
            의료 진단·처방은 답할 수 없어요. 진료는 의료기관과 상담해 주세요.
          </p>
        </section>
      </div>
    </main>
  );
}

function HelpRow({
  href,
  icon,
  title,
  sub,
  auth = false,
}: {
  href: string;
  icon: 'question' | 'talk';
  title: string;
  sub: string;
  auth?: boolean;
}) {
  const className = 'group flex min-h-[68px] items-center gap-3.5 py-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary';
  const body = (
    <>
      <ConsultIcon name={icon} className="h-[22px] w-[22px] shrink-0 text-[#15695E]" />
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-bold leading-[1.45] text-[#1E2621] decoration-1 underline-offset-4 group-hover:underline">{title}</span>
        <span className="mt-0.5 block break-keep text-[14px] text-[#5C645A]">{sub}</span>
      </span>
      <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#8D8877]" />
    </>
  );
  return (
    <li className="border-b border-[#E2DACB]">
      {auth ? (
        <AuthEntryLink href={href} className={className}>{body}</AuthEntryLink>
      ) : (
        <Link href={href} className={className}>{body}</Link>
      )}
    </li>
  );
}

function InquiryListSection({ staffUser }: { staffUser: boolean }) {
  const searchParams = useSearchParams();
  const { boards, isLoading: boardsLoading, error: boardsError, refetch: refetchBoards } = useBoards();
  const boardIds = useMemo(
    () =>
      INQUIRY_BOARD_TYPES.map((type) => boards.find((board) => board.boardType === type)?.id).filter(
        (id): id is number => typeof id === 'number',
      ),
    [boards],
  );
  const feed = useInquiryFeed(boardIds);
  const [filter, setFilter] = useState<InquiryStatusFilter>(
    staffUser && searchParams.get('status') === 'pending' ? 'pending' : 'all',
  );
  const shown = filterInquiries(feed.items, staffUser ? filter : 'all');
  const pendingCount = filterInquiries(feed.items, 'pending').length;
  const isLoading = boardsLoading || (boardIds.length > 0 && feed.totalElements === null && !feed.error);
  const error = boardsError ?? feed.error;
  const heading = staffUser ? '전체 문의' : '내 문의';
  const tabs = useMemo<UnderlineTab[]>(
    () => [
      { key: 'all', label: '전체' },
      { key: 'pending', label: feed.complete ? '답변대기' : '불러온 문의 중 답변대기', count: pendingCount },
    ],
    [feed.complete, pendingCount],
  );

  return (
    <section aria-label={heading}>
      <HomeSectionHeading title={heading} note={feed.totalElements !== null ? `${feed.totalElements}건` : undefined} />

      {staffUser && feed.totalElements !== null ? (
        <UnderlineTabs tabs={tabs} selectedKey={filter} onSelect={(key) => setFilter(key as InquiryStatusFilter)} label="답변 상태" itemName="상태" />
      ) : null}

      <div>
        {error ? (
          <div className="mt-4">
            <ErrorMessage message={error} className="!rounded-hf-m" />
            <button
              type="button"
              onClick={() => void (boardsError ? refetchBoards() : feed.retry())}
              className="hf-btn hf-btn-light mt-3 min-h-11 rounded-hf-m border border-[#CCC3B2] px-4 text-[14px] font-bold text-[#1E2621]"
            >
              다시 불러오기
            </button>
          </div>
        ) : isLoading ? (
          <div className="space-y-3 py-4" aria-busy="true" aria-label="문의 불러오는 중">
            {[0, 1].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-hf-m bg-[#F4EEE3]" />
            ))}
          </div>
        ) : boardIds.length === 0 ? (
          <p className="border-b border-[#E2DACB] py-8 text-center text-[14px] leading-[1.7] text-[#5C645A]">문의 게시판을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
        ) : shown.length > 0 ? (
          <ul>
            {shown.map((post) => (
              <InquiryRow
                key={post.id}
                post={post}
                href={staffUser ? `/community/posts/${post.id}` : `/consult/${post.id}`}
              />
            ))}
          </ul>
        ) : !feed.complete ? (
          <p className="border-b border-[#E2DACB] py-8 text-center text-[14px] leading-[1.7] text-[#5C645A]">
            불러온 문의 중에는 {staffUser && filter === 'pending' ? '답변대기가' : '보여줄 문의가'} 없어요. 더 불러와 확인해 주세요.
          </p>
        ) : (
          <p className="border-b border-[#E2DACB] py-8 text-center text-[14px] leading-[1.7] text-[#5C645A]">
            {staffUser
              ? filter === 'pending' ? '답변을 기다리는 문의가 없어요.' : '등록된 문의가 없어요.'
              : '아직 남긴 문의가 없어요.'}
          </p>
        )}

        {!error && !isLoading && !feed.complete ? (
          <button
            type="button"
            onClick={() => void feed.loadMore()}
            disabled={feed.isLoading}
            className="hf-btn hf-btn-light mt-4 flex h-12 w-full items-center justify-center rounded-hf-m border border-[#CCC3B2] text-[14px] font-bold text-[#1E2621] hover:bg-[#F3EDE1] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {feed.isLoading ? '불러오는 중…' : '문의 더 보기'}
          </button>
        ) : null}
      </div>
    </section>
  );
}
