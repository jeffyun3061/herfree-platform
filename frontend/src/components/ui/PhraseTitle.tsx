import { Fragment } from 'react';

/** 제목이 한 줄에 안 들어가면 쉼표나 '|' 뒤에서 줄을 바꾼다. */
export function PhraseTitle({ title }: { title: string }) {
  return title.split(/(?<=[,|]) /).map((part, index) => (
    <Fragment key={index}>
      {index > 0 ? ' ' : null}
      <span className="inline-block">{part.replace(/ \|$/, '\u00A0|')}</span>
    </Fragment>
  ));
}
