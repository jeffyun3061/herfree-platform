import { Fragment } from 'react';
import { parseColumnBody } from '@/domain/content/columnBody';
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

/** 칼럼 본문. "## " 소제목과 "> " 인용만 꾸미고 나머지는 글 그대로 보여준다. */
export function ColumnBody({ text, className }: { text: string; className?: string }) {
  const blocks = parseColumnBody(text);
  return (
    <div className={cn('column-body', className)}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <h2 key={index} className="column-body__heading">
              {block.text}
            </h2>
          );
        }
        if (block.type === 'quote') {
          return (
            <blockquote key={index} className="column-body__quote">
              <Lines lines={block.lines} />
            </blockquote>
          );
        }
        return (
          <p key={index}>
            <Lines lines={block.lines} />
          </p>
        );
      })}
    </div>
  );
}
