'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { POPULAR_FAQ_TITLE } from '@/components/faq/FaqPicture';
import { FaqList } from '@/components/faq/FaqList';
import { QnaDeepLinkSync } from '@/components/faq/QnaDeepLinkSync';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { UnderlineTabs } from '@/components/ui/UnderlineTabs';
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
import { useAskAnonymouslyLink } from '@/hooks/useAskAnonymouslyLink';
import { cn } from '@/lib/cn';

const TABS = [
  { key: null, label: '전체', count: FAQ_ENTRIES.length },
  ...FAQ_CATEGORIES.map((category) => ({
    key: category,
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
export function FaqExplorer() {
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [targetKey, setTargetKey] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { askLabel, askHref, relationshipHref } = useAskAnonymouslyLink();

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

  const selectCategory = (next: string | null) => {
    setQuery('');
    setCategory(next);
    // PC에서는 분류가 옆에 따라다닌다. 아래까지 내려간 뒤 고르면 새 목록의 처음부터 보여 준다.
    const list = listRef.current;
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: 'start' });
  };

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
        className="mt-4 flex min-h-11 items-center gap-2.5 rounded-hf-m border border-[#CCC3B2] px-3.5 text-[14px] font-bold text-primary transition-colors hover:bg-[#F4EEE3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary lg:max-w-[360px]"
      >
        <LineIcon name={link.icon} />
        <span className="flex-1">{link.label}</span>
        <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#8D8877]" />
      </AuthEntryLink>
    );
  };

  // 폰에서는 목록 끝, PC에서는 분류 아래 옆 칸에 둔다.
  const renderAsk = (className: string) => (
    <section aria-label="직접 물어보기" className={cn('rounded-hf-l bg-[#0B3B36] p-5 text-white', className)}>
      <h2 className="break-keep text-[16px] font-bold leading-[1.5]">원하는 답이 없나요?</h2>
      <p className="mt-0.5 break-keep text-[14px] leading-[1.6] text-white/80">익명으로 물어볼 수 있어요</p>
      <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-1">
        <AuthEntryLink
          href={askHref}
          className="flex min-h-12 items-center justify-center rounded-hf-m bg-[#FFFDF8] px-2 text-center text-[14px] font-bold text-[#0B3B36] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFDF8]"
        >
          {askLabel}
        </AuthEntryLink>
        <Link
          href="/consult"
          className="flex min-h-12 items-center justify-center rounded-hf-m border border-white/40 px-2 text-[14px] font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFDF8]"
        >
          상담문의
        </Link>
      </div>
    </section>
  );

  return (
    <div className="hf-page-x">
      <Suspense fallback={null}>
        <QnaDeepLinkSync onFaq={openFaq} onCategory={openCategory} />
      </Suspense>

      <div className="mt-4 lg:mt-5" role="search">
        <label className="flex items-center gap-2 rounded-hf-m border border-[#CCC3B2] bg-hf-card pl-3.5 pr-2 focus-within:border-primary">
          <svg className="shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5C645A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.4-3.4" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setCategory(null);
            }}
            maxLength={50}
            aria-label="FAQ 검색"
            placeholder="재발 · 고지 · 검사 검색"
            className="h-12 min-w-0 flex-1 appearance-none bg-transparent text-[16px] font-medium text-[#1E2621] outline-none placeholder:text-[#757C73] [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-[#5C645A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              aria-label="검색어 지우기"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          ) : null}
        </label>
      </div>

      <div className="mt-2 lg:mt-7 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-12">
        {/* 이 칸이 한 화면에 다 들어올 때만 따라다닌다. 낮은 화면에서는 아래 카드가 가려진다. */}
        <div className="lg:top-[88px] lg:[@media(min-height:760px)]:sticky">
          <UnderlineTabs
            tabs={TABS}
            selectedKey={category}
            onSelect={(key) => selectCategory(key as string | null)}
            label="FAQ 분류"
            itemName="분류"
            sideOnDesktop
          />
          {renderAsk('mt-6 hidden lg:block')}
        </div>

        <div ref={listRef} className="mt-7 flex scroll-mt-24 flex-col gap-9 lg:mt-1">
          {isSearching ? (
            <>
              <p className="sr-only" role="status">
                검색 결과 {results.length}개
              </p>
              {results.length > 0 ? (
                <FaqList title="검색 결과" note={`${results.length}개`} entries={results} renderShortcut={renderShortcut} />
              ) : (
                <div className="border-y border-[#E2DACB] px-5 py-10 text-center">
                  <p className="text-[16px] font-bold text-[#1E2621]">맞는 질문을 찾지 못했어요</p>
                  <p className="mt-1.5 text-[14px] leading-[1.6] text-[#5C645A]">짧은 단어로 다시 찾아보세요.</p>
                </div>
              )}
            </>
          ) : category ? (
            <FaqList key={category} title={category} entries={getFaqsByCategory(category)} renderShortcut={renderShortcut} />
          ) : (
            <>
              <FaqList title={POPULAR_FAQ_TITLE} entries={POPULAR_FAQS} renderShortcut={renderShortcut} />
              {FAQ_CATEGORIES.map((item) => {
                // 위에 고정한 질문은 한 번만 보여준다.
                const rest = getFaqsByCategory(item).filter((entry) => !isPopularFaq(entry));
                if (rest.length === 0) return null;
                return <FaqList key={item} title={item} entries={rest} renderShortcut={renderShortcut} />;
              })}
            </>
          )}

          {renderAsk('lg:hidden')}

          <p className="break-keep text-center text-[12px] leading-[1.6] text-[#666D64]">
            FAQ는 일반적인 정보예요. <br />
            진단과 치료는 의료기관과 상담해 주세요.
          </p>
        </div>
      </div>
    </div>
  );
}
