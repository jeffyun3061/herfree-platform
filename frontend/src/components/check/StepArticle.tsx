import Link from 'next/link';
import type { ReactNode } from 'react';
import { StepBackButton, StepColumns } from '@/components/check/StepArticleParts';
import { StepCheckInvite, StepCheckReturn } from '@/components/check/StepCheckInvite';
import { StepPhotoCard } from '@/components/check/StepPhoto';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { JOURNEY_STEPS, stepHref } from '@/domain/check/herfreeCheck';
import { STEP_ARTICLES, type ArticleBlock } from '@/domain/check/stepArticle';
import { PhraseTitle } from '@/components/ui/PhraseTitle';
import { cn } from '@/lib/cn';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const INLINE_LINK = cn('font-bold text-primary underline underline-offset-4', FOCUS);
const BODY = 'break-keep [text-wrap:pretty] text-[16px] leading-[1.85] text-[#2C342E] [overflow-wrap:anywhere]';

/** 굵은 글씨와 다른 단계 이름을 꾸민다. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|STEP [1-7])/).map((part, index) => {
    if (part.startsWith('**')) return <strong key={index} className="font-bold text-[#1E2621]">{part.slice(2, -2)}</strong>;
    if (/^STEP [1-7]$/.test(part)) return <Link key={index} href={stepHref(Number(part.slice(-1)))} className={INLINE_LINK}>{part}</Link>;
    return part;
  });
}

type PathItem = { state: string; label: string; href: string };

function PathRow({ state, label, href }: PathItem) {
  return (
    <Link href={href} className={cn('flex min-h-14 items-center gap-3 py-3.5 transition-colors hover:bg-[#F4EEE3]', FOCUS)}>
      <span className="min-w-0 flex-1 break-keep">
        <span className="block text-[14px] leading-[1.6] text-[#5C645A]">{state}</span>
        <span className="mt-0.5 block text-[16px] font-bold leading-[1.5] text-[#1E2621]">{label}</span>
      </span>
      <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#8D8877]" />
    </Link>
  );
}

function PathList({ items, className }: { items: PathItem[]; className: string }) {
  return (
    <ul className={cn('border-t border-[#CCC3B2]', className)}>
      {items.map((item) => (
        <li key={item.state} className="border-b border-[#E2DACB]"><PathRow {...item} /></li>
      ))}
    </ul>
  );
}

function Block({ block }: { block: ArticleBlock }) {
  switch (block.type) {
    case 'heading':
      return <h2 className="hf-display mt-12 break-keep text-[20px] font-bold leading-[1.45] tracking-[-0.01em] text-[#1E2621] [text-wrap:balance]">{block.text}</h2>;
    case 'subheading':
      return <h3 className="mt-7 break-keep text-[16px] font-bold leading-[1.6] text-[#15695E]">{inline(block.text)}</h3>;
    case 'quote':
      return <blockquote className="hf-display mt-8 hf-lift break-keep rounded-hf-l bg-[#F3ECDD] px-6 py-7 text-[20px] font-bold leading-[1.6] tracking-[-0.01em] text-[#0B3B36] [text-wrap:balance]">{block.text}</blockquote>;
    case 'speech':
      return (
        <div className="mt-5 flex flex-col gap-3.5 hf-lift rounded-hf-l bg-white px-5 py-5">
          {block.lines.map((line) => (
            <p key={line} className={cn(BODY, 'leading-[1.75]')}>{line}</p>
          ))}
        </div>
      );
    case 'paragraph':
      return (
        <p className="mt-5">
          {block.text.split('\n').map((sentence, index) => (
            <span key={index} className={cn(BODY, 'block')}>{inline(sentence)}</span>
          ))}
        </p>
      );
    case 'blanks':
      return (
        <div className="hf-lift mt-5 rounded-hf-l bg-white px-5 pb-5">
          <ul>
            {block.items.map(({ label, example }) => (
              <li key={label} className={cn('border-b border-dashed border-[#CCC3B2] pt-5', example ? 'pb-2.5' : 'pb-9')}>
                <p className="break-keep text-[16px] font-bold leading-[1.5] text-[#1E2621]">{label}</p>
                {example ? <p className="mt-1.5 break-keep text-[14px] leading-[1.6] text-[#666D64]">예) {example}</p> : null}
              </li>
            ))}
          </ul>
          <p className="mt-4 break-keep text-[14px] leading-[1.6] text-[#5C645A]">종이나 휴대폰 메모장에 적어보세요.</p>
        </div>
      );
    case 'paths':
      return <PathList items={block.items} className="mt-4" />;
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul';
      if (block.items.every(({ label }) => label)) {
        return (
          <List className="mt-5 border-t border-[#CCC3B2]">
            {block.items.map(({ label, text }, index) => (
              <li key={text} className="border-b border-[#E2DACB] py-3.5">
                <span className="block break-keep text-[16px] font-bold leading-[1.6] text-[#1E2621]">{block.ordered ? `${index + 1}. ` : ''}{label}</span>
                <span className={cn(BODY, 'mt-0.5 block leading-[1.75]')}>{inline(text)}</span>
              </li>
            ))}
          </List>
        );
      }
      return (
        <List className="mt-4 flex flex-col gap-2.5">
          {block.items.map(({ text }) => (
            <li key={text} className={cn(BODY, 'relative pl-5 leading-[1.7] before:absolute before:left-1 before:top-[0.72em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-[#C9A35B]')}>
              {inline(text)}
            </li>
          ))}
        </List>
      );
    }
  }
}

/** 테스트 결과나 밖에서 온 링크로 여는 단계별 글. step은 1부터 7까지다. */
export function StepArticle({ step: number }: { step: number }) {
  const step = JOURNEY_STEPS[number - 1];
  const { blocks, references } = STEP_ARTICLES[number - 1];
  // 테스트 안내는 글이 끝난 자리, '다음 글' 바로 위에 둔다. 마지막 글에는 '다음 글'이 없다.
  const last = blocks.at(-1);
  const links = last?.type === 'paths' ? last.items : [];
  const body = links.length ? blocks.slice(0, -1) : blocks;
  const others = links.slice(0, -1);

  return (
    <article className="hf-page-x pb-10 pt-2 lg:mx-auto lg:max-w-[640px] lg:py-8">
      <StepBackButton />
      <header className="mt-2">
        <StepPhotoCard step={number} className="min-h-[220px] justify-end pb-6 pt-10">
          <p className="text-[14px] font-bold text-[#FFE3A1]">STEP {number}</p>
          <h1 className="hf-display mt-1.5 break-keep text-[26px] font-bold leading-[1.4] tracking-[-0.02em] [text-wrap:balance]"><PhraseTitle title={step.title} /></h1>
          <p className="mt-2 break-keep text-[16px] leading-[1.7] [text-wrap:balance]">{step.goal}</p>
        </StepPhotoCard>
      </header>

      <div className="mt-8">
        {body.map((block, index) => (
          <Block key={index} block={block} />
        ))}
        {others.length > 0 && <PathList items={others} className="mt-4" />}
        <StepCheckInvite />
        {links.length > 0 && <PathList items={links.slice(-1)} className={others.length > 0 ? '-mt-px' : 'mt-4'} />}
      </div>

      {step.columns.length > 0 ? <StepColumns numbers={step.columns} /> : null}

      {references.length > 0 ? (
        <details className="group mt-12 border-y border-[#E2DACB]">
          <summary className={cn('flex min-h-14 cursor-pointer list-none items-center justify-between text-[14px] font-bold text-[#4A514B] [&::-webkit-details-marker]:hidden', FOCUS)}>
            참고한 자료 {references.length}개
            <ChevronRightIcon className="h-4 w-4 rotate-90 text-[#8D8877] group-open:-rotate-90" />
          </summary>
          <ol className="flex flex-col gap-2.5 pb-5">
            {references.map((reference) => (
              <li key={reference} className="text-[12px] leading-[1.65] text-[#666D64] [overflow-wrap:anywhere]">{reference}</li>
            ))}
          </ol>
        </details>
      ) : null}

      <p className="mt-6 break-keep text-[12px] leading-[1.7] text-[#666D64]">이해를 돕는 글이에요. 진단과 치료는 의료진과 상의해 주세요.</p>
      <p className="mt-2 break-keep text-[14px] leading-[1.7] text-[#4A514B]">
        혼자 견디기 힘든 날에는{' '}
        <a href="tel:109" className={INLINE_LINK}>
          상담전화 109
        </a>
        에 언제든 이야기할 수 있어요. 24시간 열려 있어요.
      </p>
      <StepCheckReturn />
    </article>
  );
}
