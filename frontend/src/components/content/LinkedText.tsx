import type { ReactNode } from 'react';

// Keep tag-shaped input literal, including URLs in attributes.
const token = /<\/?[a-z][^<>]*>|https?:\/\/[^\s<>"'\\“”‘’]+/gi;

function address(raw: string) {
  let end = raw.length;
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const balance = new Map(Object.entries(pairs).map(([close, open]) =>
    [close, raw.split(close).length - raw.split(open).length] as const));
  while (end) {
    const last = raw[end - 1];
    if ((balance.get(last) ?? 0) > 0) balance.set(last, balance.get(last)! - 1);
    else if (!/[.,;:!?。，、！？]/.test(last)) break;
    end--;
  }
  const href = raw.slice(0, end);
  try {
    const url = new URL(href);
    if (url.username || url.password || !/^https?:\/\/[^/]/i.test(href)) return null;
    return href;
  } catch {
    return null;
  }
}

export function LinkedText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let start = 0;
  for (const match of text.matchAll(token)) {
    if (match[0].startsWith('<') || /[\w:/]/.test(text.charAt(match.index - 1))) continue;
    const href = address(match[0]);
    if (!href) continue;
    parts.push(text.slice(start, match.index),
      <a key={match.index} href={href} target="_blank" rel="noopener noreferrer nofollow ugc"
        className="text-[#12645D] underline underline-offset-2 [overflow-wrap:anywhere]">{href}</a>);
    start = match.index + href.length;
  }
  return <>{parts}{text.slice(start)}</>;
}
