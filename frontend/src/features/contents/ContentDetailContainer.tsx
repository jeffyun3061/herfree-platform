'use client';

import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useAllContents, useContentDetail } from '@/hooks/useContents';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ShareIcon } from '@/components/ui/ShareIcon';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { ColumnBody } from '@/components/content/ColumnBody';
import { ColumnImage, ColumnRow } from '@/components/content/ColumnListParts';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import { PhraseTitle } from '@/components/ui/PhraseTitle';
import { CommentIcon, ChevronRightIcon } from '@/components/home/HomeIcons';
import { formatKstDate } from '@/domain/common/format';
import { findColumnNeighbors } from '@/domain/content/columnList';
import { contentUrl, shareContent } from '@/domain/content/share';
import { estimateReadMinutes, type Content } from '@/domain/content/types';
import { getErrorMessage } from '@/lib/api/client';
import { canNavigateBackInApp, navigateBack } from '@/lib/navigateBack';

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0A1411]/60 text-white transition-colors hover:bg-[#0A1411]/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFDF8]"
    >
      {children}
    </button>
  );
}

const SHARE_MESSAGES = {
  copied: '링크를 복사했어요',
  failed: '링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요',
} as const;

/** initialContent는 서버가 미리 읽은 공개 글. 없으면 예전처럼 화면에서 읽는다. */
export default function ContentDetailContainer({ initialContent }: { initialContent: Content | null }) {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const fromCheck = useSearchParams().get('from') === 'check';
  const contentId = Number(params.contentId);
  const { content, isLoading, error } = useContentDetail(contentId, initialContent);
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

  const goBack = () => {
    // 테스트의 단계별 글에서 왔으면 보던 자리로 돌아간다.
    if (fromCheck && canNavigateBackInApp()) router.back();
    else navigateBack(router, { pathname, fallbackHref: fromCheck ? '/check' : '/contents' });
  };

  const handleShare = async () => {
    const result = await shareContent({ title: content.title, url: contentUrl(content.id, window.location.origin) });
    setShareMessage(result === 'copied' || result === 'failed' ? SHARE_MESSAGES[result] : null);
    if (result === 'copied') setTimeout(() => setShareMessage(null), 2500);
  };

  const neighborRows = [
    neighbors?.previous ? { label: '이전 글', content: neighbors.previous } : null,
    neighbors?.sameCategory ? { label: '같은 분류', content: neighbors.sameCategory } : null,
  ].filter((item): item is { label: string; content: Content } => item != null);

  return (
    <article className="hf-scroll-pad-nav mx-auto max-w-app lg:max-w-[760px]">
      <section className="relative flex min-h-[340px] flex-col justify-end overflow-hidden bg-[#2B3A34] lg:mt-4 lg:min-h-[380px] lg:rounded-hf-l">
        <span className="absolute inset-0">
          <ColumnImage content={content} />
        </span>
        <div className="absolute inset-x-4 z-20 flex justify-between" style={{ top: 'var(--hf-page-pt)' }}>
          <RoundButton label={fromCheck ? '보던 글로 돌아가기' : '칼럼 목록으로 돌아가기'} onClick={goBack}>
            <ChevronRightIcon className="h-5 w-5 rotate-180" />
          </RoundButton>
          <RoundButton label="칼럼 공유하기" onClick={() => void handleShare()}>
            <ShareIcon />
          </RoundButton>
        </div>
        {/* 밝은 사진에서도 흰 글자가 읽히도록 글자 뒤는 늘 어둡게 둔다. */}
        <div className="relative z-10 bg-[linear-gradient(to_top,rgba(10,20,17,.86)_0,rgba(10,20,17,.62)_calc(100%-88px),transparent_100%)] px-[var(--hf-page-px)] pb-6 pt-[104px] text-white lg:px-8 lg:pb-8">
          <p className="text-[12px] font-bold leading-[1.4]">{content.category}</p>
          <h1 className="hf-display mt-2 break-keep text-[26px] font-bold leading-[1.4] tracking-[-0.01em] [overflow-wrap:anywhere] lg:text-[30px]">
            <PhraseTitle title={content.title} />
          </h1>
          <p className="mt-2.5 text-[12px] text-white/85">
            <time dateTime={content.createdAt}>{formatKstDate(content.createdAt)}</time> · {estimateReadMinutes(content.content)}분 읽기
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[640px] px-[var(--hf-page-px)] lg:px-0">
        <p
          role="status"
          className={shareMessage ? 'mt-4 break-keep rounded-hf-m bg-[#E6F1EC] px-4 py-3 text-center text-[14px] font-medium text-[#0B3B36]' : 'sr-only'}
        >
          {shareMessage}
        </p>

        <ColumnBody text={content.content} className="pt-8 lg:pt-10" />

        <p className="mt-5 break-keep text-[12px] leading-[1.6] text-[#666D64] [overflow-wrap:anywhere]" role="note" aria-label="의료 정보 안내">
          본 콘텐츠는 일반적인 정보 제공을 목적으로 하며, 의학적 진단이나 치료를 대신하지 않습니다. 정확한 진단과 치료는 반드시 의료기관 및 전문의 상담을 통해 진행해 주세요.
        </p>

        <section className="mt-10 flex items-center gap-3 rounded-hf-l bg-[#0B3B36] py-4 pl-5 pr-3 text-white" aria-label="개인일지로 이어가기">
          <p className="min-w-0 flex-1 break-keep">
            <span className="block text-[16px] font-bold leading-[1.45]">내 몸의 신호, 기록으로 찾아보기</span>
            <span className="mt-0.5 block text-[12px] leading-[1.5] text-white/80">하루 1분이면 충분해요</span>
          </p>
          <Link href="/journal" className="flex h-11 shrink-0 items-center rounded-hf-m bg-[#FFFDF8] px-4 text-[14px] font-bold text-[#0B3B36] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFDF8]">
            일지 쓰기
          </Link>
        </section>

        <Link
          href="/community"
          className="mt-3 flex min-h-14 items-center gap-2.5 border-b border-[#E2DACB] text-[#1E2621] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <CommentIcon className="h-5 w-5 shrink-0 text-[#15695E]" />
          <span className="flex-1 text-[14px] font-bold">이 글에 대해 이야기 나누기</span>
          <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#8D8877]" />
        </Link>

        {neighborRows.length > 0 ? (
          <section aria-label="이어 읽기" className="mt-10">
            <HomeSectionHeading title="이어 읽기" href="/contents" linkLabel="칼럼 전체보기" />
            <ul>
              {neighborRows.map((row) => (
                <ColumnRow key={row.content.id} label={row.label} content={row.content} />
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
}
