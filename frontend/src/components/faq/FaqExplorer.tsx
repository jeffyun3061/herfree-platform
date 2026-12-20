'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { FaqList } from '@/components/faq/FaqList';
import { QnaDeepLinkSync } from '@/components/faq/QnaDeepLinkSync';
import { ShellSearchIcon } from '@/components/layout/ShellTopIcons';
import {
  FAQ_CATEGORIES,
  FAQ_ENTRIES,
  POPULAR_FAQS,
  getFaqShortcut,
  getFaqsByCategory,
  isPopularFaq,
  searchFaqs,
  type FaqEntry,
} from '@/domain/faq/explore';
import { useAuth } from '@/hooks/useAuth';
import { useBoards } from '@/hooks/useBoards';
import { cn } from '@/lib/cn';

const CHIPS = [
  { category: null, label: '전체', count: FAQ_ENTRIES.length },
  ...FAQ_CATEGORIES.map((category) => ({
    category,
    label: category,
    count: getFaqsByCategory(category).length,
  })),
];

function LineIcon({ name }: { name: 'journal' | 'talk' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {name === 'journal' ? (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M9 8h6M9 12h6" />
        </>
      ) : (
        <path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.9-.9L3 21l1.9-5.6A8.5 8.5 0 1 1 21 11.5z" />
      )}
    </svg>
  );
}

/**
 * 게시판 id는 API로만 알 수 있다. 확인되지 않으면 글쓰기로 보내지 않는다.
 * 글쓰기 화면은 게시판이 없을 때 첫 게시판을 자동 선택해 닉네임으로 올라갈 수 있다.
 */
function useCommunityLinks() {
  const { isLoggedIn } = useAuth();
  const { boards, isLoading } = useBoards();
  const concernId = boards.find((board) => board.boardType === 'ANONYMOUS_QUESTION')?.id;
  const relationshipId = boards.find((board) => board.boardType === 'RELATIONSHIP')?.id;
  const writePath = `/community/write?boardId=${concernId}`;

  return {
    askLabel: concernId || isLoading ? '익명으로 물어보기' : '커뮤니티 둘러보기',
    askHref: !concernId
      ? '/community'
      : isLoggedIn
        ? writePath
        : `/login?from=${encodeURIComponent(writePath)}`,
    relationshipHref: relationshipId ? `/community/${relationshipId}` : '/community',
  };
}

export function FaqExplorer() {
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [targetKey, setTargetKey] = useState<string | null>(null);
  const selectedChipRef = useRef<HTMLButtonElement>(null);
  const { askLabel, askHref, relationshipHref } = useCommunityLinks();

  const isSearching = query.trim().length > 0;
  const results = useMemo(() => searchFaqs(query), [query]);

  const openFaq = useCallback((key: string) => {
    if (!FAQ_ENTRIES.some((entry) => entry.key === key)) return;
    setQuery('');
    setCategory(null);
    setTargetKey(key);
  }, []);

  const openCategory = useCallback((next: string) => {
    const first = getFaqsByCategory(next)[0];
    if (!first) return;
    setQuery('');
    setCategory(next);
    setTargetKey(first.key);
  }, []);

  // 필터가 반영된 화면에서 딥링크 대상을 한 번만 열고, 이후 조작은 방해하지 않는다.
  useEffect(() => {
    if (!targetKey) return;
    const target = document.getElementById(`faq-${targetKey}`);
    if (target instanceof HTMLDetailsElement) {
      target.open = true;
      target.scrollIntoView({ block: 'start' });
    }
    setTargetKey(null);
  }, [targetKey]);

  useEffect(() => {
    const chip = selectedChipRef.current;
    const scroller = chip?.parentElement;
    if (!chip || !scroller) return;
    scroller.scrollLeft = chip.offsetLeft - (scroller.clientWidth - chip.clientWidth) / 2;
  }, [category]);

  const renderShortcut = (entry: FaqEntry) => {
    const shortcut = getFaqShortcut(entry);
    if (!shortcut) return null;
    const link = {
      journal: { href: '/journal', label: '개인일지로 내 패턴 기록하기', icon: 'journal' as const },
      relationshipBoard: { href: relationshipHref, label: '연애고지 게시판 보기', icon: 'talk' as const },
      askAnonymously: { href: askHref, label: askLabel, icon: 'talk' as const },
    }[shortcut];

    return (
      <AuthEntryLink
        href={link.href}
        className="mt-3 flex min-h-11 items-center gap-2.5 rounded-[12px] border border-[#E5DDCF] px-3.5 text-[13px] font-semibold text-primary transition-colors hover:border-primary/40"
      >
        <LineIcon name={link.icon} />
        <span className="flex-1">{link.label}</span>
        <span className="text-[#9A9F94]" aria-hidden>
          ›
        </span>
      </AuthEntryLink>
    );
  };

  return (
    <>
      <Suspense fallback={null}>
        <QnaDeepLinkSync onFaq={openFaq} onCategory={openCategory} />
      </Suspense>

      <div className="hf-page-x mt-4" role="search">
        <label className="hf-card flex h-[50px] items-center gap-2.5 px-4 text-primary focus-within:outline focus-within:outline-2 focus-within:outline-primary">
          <ShellSearchIcon />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setCategory(null);
            }}
            maxLength={50}
            aria-label="FAQ 검색"
            placeholder="궁금한 내용을 검색해 보세요 (고지, 재발, 검사)"
            className="min-w-0 flex-1 bg-transparent text-[16px] text-[#1E2621] outline-none placeholder:text-[13px] placeholder:text-[#7C8279]"
          />
        </label>
      </div>

      <div className="relative mt-3.5 flex gap-2 overflow-x-auto px-5 pb-1 scrollbar-hide lg:flex-wrap" role="group" aria-label="FAQ 분류">
        {CHIPS.map((chip) => {
          const active = chip.category === category;
          return (
            <button
              key={chip.label}
              ref={active ? selectedChipRef : undefined}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setQuery('');
                setCategory(chip.category);
              }}
              className={cn('community-chip', active ? 'community-chip-active' : 'community-chip-inactive')}
            >
              {chip.label} <span className="font-medium opacity-70">{chip.count}</span>
            </button>
          );
        })}
      </div>

      <div className="hf-page-x mt-5 flex flex-col gap-6">
        {isSearching ? (
          <>
            <p className="sr-only" role="status">
              검색 결과 {results.length}개
            </p>
            {results.length > 0 ? (
              <FaqList title="검색 결과" note={`${results.length}개`} entries={results} renderShortcut={renderShortcut} />
            ) : (
              <div className="hf-card px-5 py-9 text-center">
                <p className="text-[14.5px] font-bold text-[#1E2621]">맞는 질문을 찾지 못했어요</p>
                <p className="mt-1.5 text-[13px] leading-[1.6] text-[#5C645A]">
                  짧은 단어로 다시 찾거나
                  <br />
                  아래에서 물어보세요.
                </p>
              </div>
            )}
          </>
        ) : category ? (
          <FaqList
            key={category}
            title={category}
            note={`${getFaqsByCategory(category).length}개`}
            entries={getFaqsByCategory(category)}
            renderShortcut={renderShortcut}
          />
        ) : (
          <>
            <FaqList
              title="가장 많이 찾는 질문"
              note="확진 직후라면 여기부터"
              entries={POPULAR_FAQS}
              renderShortcut={renderShortcut}
            />
            {FAQ_CATEGORIES.map((item) => {
              const entries = getFaqsByCategory(item);
              // 위에 고정한 질문은 한 번만 보여준다. 개수는 분류 버튼과 같은 전체 개수다.
              const rest = entries.filter((entry) => !isPopularFaq(entry));
              if (rest.length === 0) return null;
              return (
                <FaqList
                  key={item}
                  title={item}
                  note={`${entries.length}개`}
                  entries={rest}
                  renderShortcut={renderShortcut}
                />
              );
            })}
          </>
        )}

        <section className="rounded-[20px] bg-primary px-5 py-5 text-white shadow-[0_14px_30px_-18px_rgba(11,59,54,.6)]">
          <h2 className="hf-display text-[18px] font-extrabold">원하는 답을 못 찾으셨나요?</h2>
          <p className="mt-2 text-[13px] leading-[1.65] text-white/75">
            비슷한 경험을 한 사람들에게 익명으로 물어보세요.
            <br />
            서비스 이용 문의는 상담문의로 남겨 주세요.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <AuthEntryLink
              href={askHref}
              className="flex min-h-12 items-center justify-center gap-1.5 rounded-[13px] bg-hf-card px-2 text-[13.5px] font-bold text-primary"
            >
              <LineIcon name="talk" />
              {askLabel}
            </AuthEntryLink>
            <Link
              href="/consult"
              className="flex min-h-12 items-center justify-center rounded-[13px] border border-white/30 px-2 text-[13.5px] font-bold text-white"
            >
              상담문의
            </Link>
          </div>
        </section>

        <p className="text-center text-[12px] leading-[1.6] hf-text-muted">
          FAQ는 일반적인 정보예요.
          <br />
          진단과 치료는 의료기관과 상담해 주세요.
        </p>
      </div>
    </>
  );
}
