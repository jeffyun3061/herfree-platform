import Link from 'next/link';
import { PUBLIC_IMAGES } from '@/domain/assets/static';
import { formatDate } from '@/domain/common/format';
import { columnPlainText } from '@/domain/content/columnBody';
import { isNewColumn } from '@/domain/content/columnList';
import { CONTENT_THUMB_GRADIENTS, estimateReadMinutes, type Content } from '@/domain/content/types';
import { PhraseTitle } from '@/components/ui/PhraseTitle';
import { cn } from '@/lib/cn';

/** 칼럼 사진. 사진이 없는 글은 기본 사진에 색을 덧씌워 서로 구분되게 한다. */
export function ColumnImage({ content, className, lazy = false }: { content: Content; className?: string; lazy?: boolean }) {
  if (content.imageUrl) return <img src={content.imageUrl} alt="" loading={lazy ? 'lazy' : undefined} className={cn('h-full w-full bg-[#EFE8DB] object-cover', className)} />;
  return (
    <span className={cn('relative block h-full w-full', className)}>
      <img src={PUBLIC_IMAGES.homeHero} alt="" className="h-full w-full object-cover" />
      <span className={cn('absolute inset-0 opacity-55 mix-blend-multiply', CONTENT_THUMB_GRADIENTS[content.id % CONTENT_THUMB_GRADIENTS.length])} />
    </span>
  );
}

export function CategoryLabel({ category, className }: { category: string; className?: string }) {
  return (
    <span className={cn('inline-block rounded-[6px] bg-[#E4EFE8] px-2 py-[3px] text-[11px] font-bold leading-none text-[#245A47]', className)}>
      {category}
    </span>
  );
}

function columnMeta(content: Content): string {
  return `${formatDate(content.createdAt)} · ${estimateReadMinutes(content.content)}분 읽기`;
}

/** 처음 온 사람에게 먼저 권하는 고정 칼럼. */
export function ColumnPinnedCard({ content }: { content: Content }) {
  return (
    <Link
      href={`/contents/${content.id}`}
      className="group flex overflow-hidden rounded-hf-l bg-[#0B3B36] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span className="w-[34%] shrink-0">
        <ColumnImage content={content} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center px-4 py-5">
        <span className="text-[12px] font-bold text-[#F0C778]">확진 직후라면 여기부터</span>
        <span className="mt-1.5 line-clamp-2 break-keep text-[16px] font-bold leading-[1.45] underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">{content.title}</span>
        <span className="mt-2 text-[12px] text-white/75">{estimateReadMinutes(content.content)}분 읽기</span>
      </span>
    </Link>
  );
}

/** 맨 위 큰 사진. 홈 칼럼 카드처럼 사진 위에 제목을 얹는다. */
export function ColumnFeaturedCard({ content, isLatest }: { content: Content; isLatest: boolean }) {
  const latestLabel = isNewColumn(content.createdAt) ? '새 칼럼' : '최신 칼럼';
  return (
    <Link
      href={`/contents/${content.id}`}
      className="group relative flex aspect-square items-end overflow-hidden rounded-hf-l bg-[#2B3A34] focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-[#FFFDF8] sm:aspect-[16/10] lg:aspect-[2/1]"
    >
      <span className="absolute inset-0">
        <ColumnImage content={content} />
      </span>
      {/* 밝은 사진에서도 흰 글자가 읽히도록 글자 뒤는 늘 어둡게 둔다. */}
      <span className="relative block w-full bg-[linear-gradient(to_top,rgba(10,20,17,.86)_0,rgba(10,20,17,.62)_calc(100%-72px),transparent_100%)] px-5 pb-5 pt-[72px] text-white lg:px-7 lg:pb-7">
        <span className="block text-[12px] font-bold leading-[1.4]">{isLatest ? `${latestLabel} · ${content.category}` : content.category}</span>
        <span className="mt-1.5 line-clamp-3 break-keep text-[22px] font-bold leading-[1.4] tracking-[-0.02em] decoration-1 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline lg:text-[26px]">
          <PhraseTitle title={content.title} />
        </span>
        <span className="mt-2 block text-[12px] text-white/80">{columnMeta(content)}</span>
      </span>
    </Link>
  );
}

/** 칼럼 한 줄. label을 주면 분류 앞에 붙인다. */
export function ColumnRow({ content, label }: { content: Content; label?: string }) {
  const preview = columnPlainText(content.content);
  return (
    <li className="border-b border-[#E2DACB]">
      <Link
        href={`/contents/${content.id}`}
        className="group flex items-center gap-4 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary lg:gap-6 lg:py-5"
      >
        <span className="aspect-[4/3] w-[112px] shrink-0 overflow-hidden rounded-hf-m max-[359px]:w-[92px] lg:w-[188px]">
          <ColumnImage content={content} lazy />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-bold leading-[1.4] text-[#8A6B2A]">{label ? `${label} · ${content.category}` : content.category}</span>
          <span className="mt-1 line-clamp-3 break-keep text-[16px] font-bold leading-[1.45] tracking-[-0.01em] text-[#1E2621] decoration-1 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline lg:text-[18px]">
            <PhraseTitle title={content.title} />
          </span>
          <span className="mt-1.5 hidden break-keep text-[14px] leading-[1.6] text-[#5C645A] [overflow-wrap:anywhere] lg:line-clamp-2">{preview}</span>
          <span className="mt-1.5 block text-[12px] text-[#666D64]">{columnMeta(content)}</span>
        </span>
      </Link>
    </li>
  );
}
