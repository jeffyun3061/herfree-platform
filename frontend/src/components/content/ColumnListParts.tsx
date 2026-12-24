import Link from 'next/link';
import { PUBLIC_IMAGES } from '@/domain/assets/static';
import { formatDate } from '@/domain/common/format';
import { columnPlainText } from '@/domain/content/columnBody';
import { isNewColumn } from '@/domain/content/columnList';
import { CONTENT_THUMB_GRADIENTS, estimateReadMinutes, type Content } from '@/domain/content/types';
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

function shortDate(value: string): string {
  return formatDate(value);
}

export function ColumnPinnedCard({ content }: { content: Content }) {
  return (
    <Link
      href={`/contents/${content.id}`}
      className="flex overflow-hidden rounded-[20px] bg-[#0B3B36] text-white shadow-[0_18px_36px_-24px_rgba(7,37,31,.8)]"
    >
      <span className="w-[34%] shrink-0">
        <ColumnImage content={content} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center px-4 py-4">
        <span className="text-[12px] font-bold text-[#F0C778]">확진 직후라면 여기부터</span>
        <span className="mt-1 line-clamp-2 break-keep [overflow-wrap:anywhere] text-[16px] font-bold leading-[1.4]">{content.title}</span>
        <span className="mt-1.5 text-[12px] text-white/75">
          {estimateReadMinutes(content.content)}분 읽기 · {content.category}
        </span>
      </span>
    </Link>
  );
}

export function ColumnFeaturedCard({ content, labelAsNew }: { content: Content; labelAsNew: boolean }) {
  const preview = columnPlainText(content.content);
  return (
    <Link href={`/contents/${content.id}`} className="hf-card block overflow-hidden">
      <span className="relative block aspect-[16/9]">
        <ColumnImage content={content} />
        {labelAsNew && isNewColumn(content.createdAt) ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#F0C778] px-2.5 py-1 text-[11.5px] font-extrabold text-[#07251F]">
            NEW
          </span>
        ) : null}
      </span>
      <span className="block px-4 pb-4 pt-3.5">
        <CategoryLabel category={content.category} />
        <span className="mt-2 block break-keep [overflow-wrap:anywhere] text-[17px] font-bold leading-[1.4] text-[#1E2621]">{content.title}</span>
        {preview ? <span className="mt-1.5 line-clamp-2 text-[13px] leading-[1.6] text-[#5C645A]">{preview}</span> : null}
        <span className="mt-2 block text-[12px] text-[#6B7268]">
          {shortDate(content.createdAt)} · {estimateReadMinutes(content.content)}분 읽기
        </span>
      </span>
    </Link>
  );
}

export function ColumnRow({ content }: { content: Content }) {
  return (
    <li className="border-t border-[#F2ECE1] first:border-t-0">
      <Link
        href={`/contents/${content.id}`}
        className="flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-[#FBF7EE]"
      >
        <span className="aspect-[16/10] w-[112px] shrink-0 overflow-hidden rounded-hf-m max-[359px]:w-[96px] lg:w-[176px]">
          <ColumnImage content={content} lazy />
        </span>
        <span className="min-w-0 flex-1">
          <CategoryLabel category={content.category} />
          <span className="mt-1.5 line-clamp-2 break-keep [overflow-wrap:anywhere] text-[14.5px] font-semibold leading-[1.4] text-[#1E2621]">
            {content.title}
          </span>
          <span className="mt-1 block text-[12px] text-[#6B7268]">
            {shortDate(content.createdAt)} · {estimateReadMinutes(content.content)}분 읽기
          </span>
        </span>
      </Link>
    </li>
  );
}
