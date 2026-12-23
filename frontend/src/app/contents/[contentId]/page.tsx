'use client';

import { useParams, usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useAllContents, useContentDetail } from '@/hooks/useContents';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { ColumnBody } from '@/components/content/ColumnBody';
import { ColumnImage } from '@/components/content/ColumnListParts';
import { CommentIcon, ChevronRightIcon } from '@/components/home/HomeIcons';
import { formatDate } from '@/domain/common/format';
import { findColumnNeighbors } from '@/domain/content/columnList';
import { contentUrl, shareContent } from '@/domain/content/share';
import { estimateReadMinutes, type Content } from '@/domain/content/types';
import { getErrorMessage } from '@/lib/api/client';
import { navigateBack } from '@/lib/navigateBack';

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#1E2621] shadow-[0_6px_16px_-8px_rgba(0,0,0,.45)] transition-transform active:scale-95"
    >
      {children}
    </button>
  );
}

function NeighborCard({ label, content }: { label: string; content: Content }) {
  return (
    <Link href={`/contents/${content.id}`} className="hf-card block min-w-0 px-3.5 py-3 transition-colors hover:bg-[#FBF7EE]">
      <span className="block text-[11.5px] text-[#6B7268]">{label}</span>
      <span className="mt-1 line-clamp-2 break-keep [overflow-wrap:anywhere] text-[13.5px] font-semibold leading-[1.45] text-[#1E2621]">{content.title}</span>
    </Link>
  );
}

const SHARE_MESSAGES = {
  copied: '링크를 복사했어요',
  failed: '링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요',
} as const;

export default function ContentDetailPage() {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const contentId = Number(params.contentId);
  const { content, isLoading, error } = useContentDetail(contentId);
  const { all } = useAllContents();
  const [shareMessage, setShareMessage] = useState<string | null>(null);

  const neighbors = useMemo(
    () => (content && all ? findColumnNeighbors(all.items, content, all.complete) : null),
    [content, all],
  );

  if (isLoading) {
    return (
      <div className="mx-auto max-w-app px-5 py-12">
        <LoadingSpinner label="칼럼을 불러오는 중..." />
      </div>
    );
  }
  if (error || !content) {
    return (
      <div className="mx-auto max-w-app px-5 py-10">
        <ErrorMessage message={error ? getErrorMessage(error) : '글을 찾을 수 없습니다.'} />
      </div>
    );
  }

  const handleShare = async () => {
    const result = await shareContent({ title: content.title, url: contentUrl(content.id, window.location.origin) });
    setShareMessage(result === 'copied' || result === 'failed' ? SHARE_MESSAGES[result] : null);
    if (result === 'copied') setTimeout(() => setShareMessage(null), 2500);
  };

  const neighborCards = [
    neighbors?.previous ? { label: '‹ 이전 글', content: neighbors.previous } : null,
    neighbors?.sameCategory ? { label: '같은 분류', content: neighbors.sameCategory } : null,
  ].filter((item): item is { label: string; content: Content } => item != null);

  return (
    <article className="mx-auto max-w-app pb-[60px] lg:max-w-[760px] lg:pb-10">
      <section className="relative min-h-[250px] overflow-hidden bg-[#07251F] lg:mt-4 lg:rounded-[24px]">
        <span className="absolute inset-0">
          <ColumnImage content={content} />
        </span>
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,37,31,.15)_0%,rgba(7,37,31,.3)_40%,rgba(7,37,31,.88)_100%)]" aria-hidden />
        <div className="absolute inset-x-4 z-20 flex justify-between" style={{ top: 'var(--hf-page-pt)' }}>
          <RoundButton label="칼럼 목록으로 돌아가기" onClick={() => navigateBack(router, { pathname, fallbackHref: '/contents' })}>
            <ChevronRightIcon className="h-5 w-5 rotate-180" />
          </RoundButton>
          <RoundButton label="칼럼 공유하기" onClick={() => void handleShare()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden>
              <circle cx="18" cy="5.5" r="2.5" />
              <circle cx="6" cy="12" r="2.5" />
              <circle cx="18" cy="18.5" r="2.5" />
              <path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1" />
            </svg>
          </RoundButton>
        </div>
        <div className="relative z-10 flex min-h-[250px] flex-col items-start justify-end px-[22px] pb-[18px] pt-[72px] text-white">
          <span className="rounded-[6px] bg-white/[0.92] px-2 py-[3px] text-[11.5px] font-bold text-[#04342C]">{content.category}</span>
          <h1 className="hf-display mt-2 break-keep [overflow-wrap:anywhere] text-[23px] font-bold leading-[1.35] tracking-[-0.01em] drop-shadow-[0_2px_14px_rgba(7,37,31,.4)]">
            {content.title}
          </h1>
          <p className="mt-1.5 text-[12.5px] text-white/85">
            <time dateTime={content.createdAt}>{formatDate(content.createdAt)}</time> · 약 {estimateReadMinutes(content.content)}분 읽기
          </p>
        </div>
      </section>

      <p
        role="status"
        className={shareMessage ? 'mx-4 mt-3 rounded-xl bg-[#0B3B36] px-4 py-2.5 text-center text-[12.5px] font-medium text-white' : 'sr-only'}
      >
        {shareMessage}
      </p>

      <div className="space-y-3 px-4 pt-4">
        <div className="hf-card px-5 py-5">
          <ColumnBody text={content.content} />
        </div>

        <p className="flex gap-1.5 px-1 text-[11.5px] leading-[1.6] text-[#6B7268]" role="note" aria-label="의료 정보 안내">
          <span aria-hidden>ⓘ</span>
          <span className="break-keep [overflow-wrap:anywhere]">
            본 콘텐츠는 일반적인 정보 제공을 목적으로 하며, 의학적 진단이나 치료를 대신하지 않습니다. 정확한 진단과 치료는 반드시 의료기관 및 전문의 상담을 통해 진행해 주세요.
          </span>
        </p>

        <section className="flex items-center gap-3 rounded-[18px] bg-[#0B3B36] px-5 py-4 text-white" aria-label="개인일지로 이어가기">
          <p className="min-w-0 flex-1">
            <span className="block break-keep [overflow-wrap:anywhere] text-[15px] font-bold">내 재발 트리거, 기록으로 찾아보기</span>
            <span className="mt-0.5 block break-keep [overflow-wrap:anywhere] text-[12px] text-white/75">수면·스트레스·음주를 매일 한 번 체크해요</span>
          </p>
          <Link href="/journal" className="shrink-0 rounded-[12px] bg-[#FFFDF8] px-4 py-2.5 text-[13.5px] font-bold text-[#0B3B36]">
            일지 쓰기
          </Link>
        </section>

        <Link
          href="/community"
          className="flex min-h-[52px] items-center gap-2.5 rounded-[16px] border border-[#E2DACB] bg-hf-card px-4 text-[#1E2621] transition-colors hover:bg-[#FBF7EE]"
        >
          <CommentIcon className="h-5 w-5 text-[#0B3B36]" />
          <span className="flex-1 text-[14px] font-semibold">이 글에 대해 이야기 나누기</span>
          <span className="text-[12px] text-[#6B7268]">커뮤니티</span>
        </Link>

        {neighborCards.length > 0 ? (
          <section aria-labelledby="related-columns-heading" className="pt-2">
            <div className="mb-2 flex items-center justify-between gap-3 px-1">
              <h2 id="related-columns-heading" className="text-[15px] font-bold text-[#1E2621]">
                이어 읽기
              </h2>
              <Link href="/contents" className="inline-flex min-h-9 items-center text-[12.5px] text-[#6B7268] hover:text-[#2B332E]">
                전체 칼럼 <span className="ml-1" aria-hidden>›</span>
              </Link>
            </div>
            <div className={neighborCards.length > 1 ? 'grid grid-cols-2 gap-2.5' : 'grid grid-cols-1'}>
              {neighborCards.map((card) => (
                <NeighborCard key={card.content.id} label={card.label} content={card.content} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </article>
  );
}
