'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { usePostList } from '@/hooks/usePosts';
import { useContentList } from '@/hooks/useContents';
import { FAQ_GROUPS } from '@/domain/faq/content';
import { getBoardLabelClass } from '@/domain/board/types';
import { noticeHref } from '@/domain/post/noticeHref';
import { getContentPreview } from '@/domain/content/types';
import { BackButton } from '@/components/ui/BackButton';
import { communityBoardLabel } from '@/components/community/CommunityPostRow';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { cn } from '@/lib/cn';

type SearchResult = {
  id: string;
  type: 'community' | 'content' | 'faq';
  label: string;
  labelClass?: string;
  title: string;
  description: string;
  href: string;
};

const RECOMMENDED_KEYWORDS = ['재발', '영양제', '연애고지', '전조증상', '확진초기', '수면'];

const RESULT_GROUP_LABELS: Record<SearchResult['type'], string> = {
  community: '커뮤니티',
  content: '칼럼',
  faq: 'FAQ',
};

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function HighlightText({
  text,
  query,
  className,
}: {
  text: string;
  query: string;
  className?: string;
}) {
  const index = text.toLowerCase().indexOf(query);
  if (!query || index < 0) return <span className={className}>{text}</span>;

  return (
    <span className={className}>
      {text.slice(0, index)}
      <mark className="rounded-[4px] bg-[#FBE9C6] text-inherit">
        {text.slice(index, index + query.length)}
      </mark>
      {text.slice(index + query.length)}
    </span>
  );
}

function ResultRow({ result, query }: { result: SearchResult; query: string }) {
  return (
    <Link
      href={result.href}
      className="group block py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
    >
      {/* FAQ는 구역 제목과 같은 말이라 줄마다 되풀이하지 않는다. */}
      {result.type === 'faq' ? null : (
        <span className={cn('mb-1 block text-[12px] font-bold leading-[1.4]', result.labelClass ?? 'text-[#8A6B2A]')}>
          {result.label}
        </span>
      )}
      <HighlightText
        text={result.title}
        query={query}
        className="line-clamp-2 break-keep text-[16px] font-bold leading-[1.45] tracking-[-0.01em] text-[#1E2621] decoration-1 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline"
      />
      <HighlightText
        text={result.description}
        query={query}
        className="mt-1 line-clamp-2 break-keep text-[14px] leading-[1.6] text-[#5C645A] [overflow-wrap:anywhere]"
      />
    </Link>
  );
}

function ResultGroup({ title, results, query }: { title: string; results: SearchResult[]; query: string }) {
  return (
    <section aria-label={`${title} 검색 결과`}>
      <h2 className="border-b border-[#CCC3B2] pb-2 text-[16px] font-bold leading-[1.5] text-[#1E2621]">{title}</h2>
      <ul className="[&>li]:border-b [&>li]:border-[#E2DACB]">
        {results.map((result) => (
          <li key={result.id}>
            <ResultRow result={result} query={query} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function GuestCommunitySearchLock({ loginFrom }: { loginFrom: string }) {
  return (
    <section aria-label="회원 안내" className="hf-lift rounded-hf-l bg-[#0B3B36] px-5 pb-5 pt-6 text-white">
      <h2 className="hf-display break-keep text-[20px] font-bold leading-[1.4] tracking-[-0.01em]">
        커뮤니티 검색은 <br />
        회원 전용이에요
      </h2>
      <p className="mt-2 text-[14px] leading-[1.6] text-white/80">칼럼·FAQ는 계속 검색할 수 있어요.</p>
      <Link
        href={`/login?from=${loginFrom}`}
        className="hf-btn mt-4 flex h-12 items-center justify-center rounded-hf-m bg-[#FFFDF8] text-[14px] font-bold text-[#0B3B36] hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFDF8]"
      >
        로그인하고 검색하기
      </Link>
    </section>
  );
}

export default function CommunitySearchPage() {
  const pathname = usePathname();
  const { isLoggedIn, isReady } = useAuth();
  const [keyword, setKeyword] = useState('');
  const query = normalize(keyword);
  const loginFrom = encodeURIComponent(pathname);

  const { postPage, isLoading: postsLoading, error: postsError } = usePostList(
    undefined,
    20,
    query,
    'createdAt,desc',
    undefined,
    { enabled: isReady && isLoggedIn && Boolean(query) },
  );
  const { contentPage, isLoading: contentsLoading, error: contentsError } = useContentList(undefined, 30);

  const results = useMemo<SearchResult[]>(() => {
    if (!query) return [];

    // 검색 도중 로그인이 풀려도 먼저 받아 둔 회원용 글이 남지 않게 한다.
    const communityPosts = isLoggedIn ? postPage.content : [];
    const communityResults = communityPosts.map((post) => ({
      id: `post-${post.id}`,
      type: 'community' as const,
      label: communityBoardLabel(post),
      labelClass: getBoardLabelClass(post.boardType),
      title: post.title,
      description: post.contentPreview || '게시글 내용을 확인해 보세요.',
      href: noticeHref(post),
    }));

    const contentResults = contentPage.content
      .filter((content) => {
        const haystack = `${content.title} ${content.category} ${content.content}`.toLowerCase();
        return haystack.includes(query);
      })
      .slice(0, 10)
      .map((content) => ({
        id: `content-${content.id}`,
        type: 'content' as const,
        label: content.category || '칼럼',
        title: content.title,
        description: getContentPreview(content.content, 90),
        href: `/contents/${content.id}`,
      }));

    const faqResults = FAQ_GROUPS.flatMap((group, groupIndex) =>
      group.items
        // 딥링크는 원본 순번을 쓰므로 거르기 전에 순번을 붙인다.
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => `${item.question} ${item.answer}`.toLowerCase().includes(query))
        .map(({ item, index }) => ({
          id: `faq-${groupIndex}-${index}`,
          type: 'faq' as const,
          label: 'FAQ',
          title: item.question,
          description: item.answer,
          href: `/qna?faq=${groupIndex}-${index}#faq-${groupIndex}-${index}`,
        })),
    ).slice(0, 8);

    return [...communityResults, ...contentResults, ...faqResults];
  }, [contentPage.content, isLoggedIn, postPage.content, query]);

  const isLoading = Boolean(query) && (postsLoading || contentsLoading);
  // 일부를 못 불러왔는데 '결과 없음'으로 보이면 글이 없는 줄 안다.
  const failedLabels = [isLoggedIn && postsError && '커뮤니티', contentsError && '칼럼'].filter(Boolean).join('·');
  const showGuestLock = isReady && !isLoggedIn;
  const groupedResults = useMemo(
    () => ({
      community: results.filter((result) => result.type === 'community'),
      content: results.filter((result) => result.type === 'content'),
      faq: results.filter((result) => result.type === 'faq'),
    }),
    [results],
  );

  return (
    <main className="mx-auto flex min-h-screen max-w-app flex-col bg-hf-page pb-8 lg:max-w-[760px]">
      <div
        className="flex items-center gap-1 px-[var(--hf-page-px)]"
        style={{ paddingTop: 'var(--hf-page-pt)' }}
      >
        <BackButton
          fallbackHref="/community"
          label="이전 화면으로"
          className="-ml-3 !h-11 !w-11 !rounded-hf-m hover:!bg-transparent"
        />
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-hf-m border border-[#CCC3B2] bg-hf-card pl-3.5 pr-2 focus-within:border-primary">
          <svg className="shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5C645A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.4-3.4" />
          </svg>
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="이야기 · 칼럼 · FAQ 검색"
            aria-label="검색어"
            className="h-11 min-w-0 flex-1 bg-transparent text-[16px] font-medium text-[#1E2621] outline-none placeholder:text-[#757C73]"
            autoFocus
          />
          {keyword && (
            <button
              type="button"
              onClick={() => setKeyword('')}
              className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-[#5C645A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              aria-label="검색어 지우기"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </label>
      </div>

      <section className="flex-1 px-[var(--hf-page-px)] py-5">
        {!query && (
          <div>
            <p className="mb-3 text-[14px] font-bold text-[#1E2621]">추천 검색어</p>
            <div className="flex flex-wrap gap-2">
              {RECOMMENDED_KEYWORDS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setKeyword(item)}
                  className="hf-btn hf-btn-light h-11 rounded-hf-m border border-[#CCC3B2] px-4 text-[14px] font-medium text-[#1E2621] hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="py-12">
            <LoadingSpinner label="검색 중..." />
          </div>
        ) : query ? (
          <div className="flex flex-col gap-9">
            {results.length > 0 ? (
              <p className="-mb-4 text-[14px] text-[#5C645A]">결과 {results.length}개를 보여드려요</p>
            ) : null}
            {showGuestLock ? <GuestCommunitySearchLock loginFrom={loginFrom} /> : null}
            {failedLabels ? (
              <p role="alert" className="border-y border-[#E2DACB] py-5 text-[14px] leading-[1.6] text-[#A2452F]">
                {failedLabels} 결과를 불러오지 못했어요. <br />
                잠시 후 다시 검색해 주세요.
              </p>
            ) : null}
            {results.length === 0 && !failedLabels ? (
              <div className="py-10 text-center">
                <h2 className="break-keep text-[16px] font-bold leading-[1.5] text-[#1E2621] [overflow-wrap:anywhere]">
                  ‘{keyword.trim()}’에 대한 결과가 없어요
                </h2>
                <p className="mt-1.5 text-[14px] leading-[1.6] text-[#5C645A]">다른 키워드로 검색해보세요</p>
              </div>
            ) : null}
            {(['community', 'content', 'faq'] as const).map((type) =>
              groupedResults[type].length > 0 ? (
                <ResultGroup key={type} title={RESULT_GROUP_LABELS[type]} results={groupedResults[type]} query={query} />
              ) : null,
            )}
          </div>
        ) : null}
      </section>
    </main>
  );
}
