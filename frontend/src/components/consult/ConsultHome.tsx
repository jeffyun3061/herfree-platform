'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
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
import { cn } from '@/lib/cn';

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

      <div className="space-y-7 px-5 pt-3">
        <section>
          <p className="text-[12px] font-semibold text-[#8A7F6E]">헤르프리 운영팀</p>
          <h2 className="hf-display mt-1.5 break-keep text-[26px] font-bold leading-[1.35] text-[#1E2621]">
            무엇이든
            <br />
            편하게 물어보세요
          </h2>
          <p className="mt-2.5 break-keep text-[13.5px] leading-[1.65] text-[#6B7268]">
            글로 남겨주시면 운영자가 직접 답해드려요.
            <br />
            문의는 나와 운영자만 볼 수 있어요.
          </p>

          <div className="hf-card mt-5 p-3.5">
            <ul className="grid grid-cols-3 gap-2">
              {PROMISES.map((item) => (
                <li key={item.label} className="flex flex-col items-center rounded-[14px] bg-[#F4EFE5] px-1 py-3 text-center">
                  <ConsultIcon name={item.icon} className="h-[18px] w-[18px] text-[#245A47]" />
                  <span className="mt-1.5 text-[12.5px] font-bold text-[#1E2621]">{item.label}</span>
                  <span className="mt-0.5 text-[11px] text-[#6B7268]">{item.sub}</span>
                </li>
              ))}
            </ul>
            {!staffUser && (
              <AuthEntryLink
                href={isLoggedIn ? WRITE_PATH : `/login?from=${encodeURIComponent(WRITE_PATH)}`}
                className="mt-3 flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] bg-[#0B3B36] text-[15px] font-bold text-white"
              >
                <ConsultIcon name="pencil" className="h-[18px] w-[18px]" />
                문의 남기기
              </AuthEntryLink>
            )}
          </div>
        </section>

        {isReady && isLoggedIn && user ? <InquiryListSection key={user.userId} staffUser={staffUser} /> : null}

        <section>
          <h2 className="text-[16px] font-bold text-[#1E2621]">먼저 찾아보면 더 빨라요</h2>
          <ul className="hf-card mt-3 overflow-hidden">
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
              sub="증상·고민은 같은 경험을 한 사람들이 답해줘요"
              auth
            />
          </ul>
          <p className="mt-4 flex items-start gap-1.5 break-keep text-[12px] leading-[1.6] text-[#6B7268]">
            <ConsultIcon name="shield" className="mt-[1px] h-3.5 w-3.5 shrink-0" />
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
  const className = 'flex min-h-[68px] items-center gap-3 px-4 py-3.5';
  const body = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E4EFE8] text-[#245A47]">
        <ConsultIcon name={icon} className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-bold text-[#1E2621]">{title}</span>
        <span className="mt-0.5 block break-keep text-[12px] text-[#6B7268]">{sub}</span>
      </span>
      <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#9AA096]" />
    </>
  );
  return (
    <li className="border-t border-[#EFE9DD] first:border-t-0">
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
  const headingId = 'consult-inquiry-heading';

  return (
    <section aria-labelledby={headingId}>
      <div className="flex items-baseline justify-between">
        <h2 id={headingId} className="text-[16px] font-bold text-[#1E2621]">
          {staffUser ? '전체 문의' : '내 문의'}
        </h2>
        {feed.totalElements !== null ? (
          <span className="text-[12.5px] text-[#6B7268]">{feed.totalElements}건</span>
        ) : null}
      </div>

      {staffUser && feed.totalElements !== null ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(['all', 'pending'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={cn('community-chip', filter === value ? 'community-chip-active' : 'community-chip-inactive')}
            >
              {value === 'all'
                ? '전체'
                : feed.complete
                  ? `답변대기 ${pendingCount}`
                  : `불러온 문의 중 답변대기 ${pendingCount}건`}
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-3">
        {error ? (
          <div className="hf-card space-y-3 p-4">
            <ErrorMessage message={error} />
            <button
              type="button"
              onClick={() => void (boardsError ? refetchBoards() : feed.retry())}
              className="min-h-11 rounded-xl px-3 text-[13px] font-bold text-[#0B3B36]"
            >
              다시 불러오기
            </button>
          </div>
        ) : isLoading ? (
          <div className="hf-card space-y-3 p-4" aria-busy="true" aria-label="문의 불러오는 중">
            {[0, 1].map((i) => (
              <div key={i} className="h-11 animate-pulse rounded-lg bg-[#F1ECE2]" />
            ))}
          </div>
        ) : boardIds.length === 0 ? (
          <p className="hf-card p-4 text-[13px] text-[#6B7268]">문의 게시판을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
        ) : shown.length > 0 ? (
          <ul className="hf-card overflow-hidden">
            {shown.map((post) => (
              <InquiryRow
                key={post.id}
                post={post}
                href={staffUser ? `/community/posts/${post.id}` : `/consult/${post.id}`}
              />
            ))}
          </ul>
        ) : !feed.complete ? (
          <p className="hf-card p-4 text-center text-[13px] text-[#6B7268]">
            불러온 문의 중에는 {staffUser && filter === 'pending' ? '답변대기가' : '보여줄 문의가'} 없어요. 더 불러와 확인해 주세요.
          </p>
        ) : (
          <p className="hf-card p-4 text-center text-[13px] text-[#6B7268]">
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
            className="mt-3 flex min-h-11 w-full items-center justify-center rounded-[14px] border border-[#E5DDCF] text-[13.5px] font-bold text-[#245A47] disabled:opacity-60"
          >
            {feed.isLoading ? '불러오는 중…' : '문의 더 보기'}
          </button>
        ) : null}
      </div>
    </section>
  );
}
