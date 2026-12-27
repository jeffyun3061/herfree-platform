'use client';

import Link from 'next/link';
import { BrandMark } from '@/components/brand/BrandMark';
import { InlineTopActions } from '@/components/layout/InlineTopActions';
import { cn } from '@/lib/cn';

type ScreenHeaderProps = {
  /** 생략하면 로고·상단 아이콘 줄만 보인다. */
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  eyebrow?: string;
  titleAs?: 'h1' | 'h2' | 'div';
  titleClassName?: string;
  tone?: 'default' | 'editorial' | 'media' | 'community';
  actions?: React.ReactNode | false;
  className?: string;
  topPadding?: boolean;
  inset?: 'default' | 'narrow';
};

export function ScreenHeader({
  title,
  subtitle,
  eyebrow,
  titleAs = 'h1',
  titleClassName,
  tone = 'default',
  actions,
  className,
  topPadding = true,
  inset = 'default',
}: ScreenHeaderProps) {
  const TitleTag = titleAs;

  return (
    <div
      className={cn(
        'hf-screen-header-block',
        `hf-screen-header--${tone}`,
        inset === 'narrow' && 'hf-screen-header-block--narrow',
        !topPadding && 'hf-screen-header-block--flat',
        className,
      )}
    >
      {actions !== false ? (
        <div className="hf-inner-top flex h-11 items-center justify-between gap-3">
          <Link href="/" aria-label="헤르프리 홈" className="-ml-1 flex h-11 w-11 items-center pl-1">
            <BrandMark variant="glyph" />
          </Link>
          <div className="shrink-0">{actions ?? <InlineTopActions />}</div>
        </div>
      ) : null}
      {title ? (
        <div className={cn(actions !== false && 'mt-3')}>
          {eyebrow ? <p className="hf-screen-eyebrow">{eyebrow}</p> : null}
          <TitleTag
            className={cn(
              'hf-display hf-screen-title break-words text-[26px] font-extrabold leading-[1.2] tracking-[-0.02em] text-[#1E2621]',
              titleClassName,
            )}
          >
            {title}
          </TitleTag>
        </div>
      ) : null}
      {subtitle ? <p className="hf-screen-subtitle">{subtitle}</p> : null}
    </div>
  );
}
