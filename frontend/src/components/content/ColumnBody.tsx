import { Fragment } from 'react';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { parseColumnBody, type ColumnBlock } from '@/domain/content/columnBody';
import { cn } from '@/lib/cn';

function Lines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 && <br />}
          {line}
        </Fragment>
      ))}
    </>
  );
}

function Block({ block }: { block: ColumnBlock }) {
  switch (block.type) {
    case 'heading':
      return <h2 className="column-body__heading hf-display">{block.text}</h2>;
    case 'subheading':
      return <h3 className="column-body__subheading">{block.text}</h3>;
    case 'quote':
      return (
        <blockquote className="column-body__quote">
          <Lines lines={block.lines} />
        </blockquote>
      );
    case 'list':
      return (
        <ul className="column-body__list">
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      );
    case 'divider':
      return <hr className="column-body__divider" />;
    case 'sources':
      return (
        <details className="column-body__sources group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-bold text-[#44534B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
            <span>
              {block.title} <span className="font-medium text-[#666D64]">{block.items.length}개</span>
            </span>
            <ChevronRightIcon className="h-4 w-4 shrink-0 rotate-90 text-[#8D8877] group-open:-rotate-90" />
          </summary>
          <ol className="list-decimal space-y-2 pb-4 pl-5 text-[12px] leading-[1.6] text-[#5C645A]">
            {block.items.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ol>
        </details>
      );
    default:
      return (
        <p>
          <Lines lines={block.lines} />
        </p>
      );
  }
}

/** 칼럼 본문. 소제목·목록·인용·출처만 꾸미고 나머지는 글 그대로 보여준다. */
export function ColumnBody({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn('column-body', className)}>
      {parseColumnBody(text).map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </div>
  );
}
